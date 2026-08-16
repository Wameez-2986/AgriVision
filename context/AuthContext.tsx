import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useAuth as useClerkAuth, useUser as useClerkUser } from '@clerk/clerk-expo';
import { api } from '../services/api';
import { registerForPushNotificationsAsync, getExpoPushTokenSafely } from '../services/notificationService';
import { supabase } from '../services/supabaseClient';
import { sanitizeLog } from '../utils/securityConfig';

export interface User {
  id: string;
  clerk_user_id: string;
  email: string;
  fullName: string;
  phoneNumber: string;
  role: 'farmer' | 'buyer' | null;
  isKycComplete: boolean;
  profileImage?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  selectRole: (role: 'farmer' | 'buyer' | null) => Promise<{ success: boolean; error?: string }>;
  clearRole: () => Promise<{ success: boolean; error?: string }>;
  getToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { userId, isSignedIn, isLoaded: authLoaded, signOut, getToken: getClerkToken } = useClerkAuth();
  const { user: clerkUser, isLoaded: userLoaded } = useClerkUser();
  const [dbUser, setDbUser] = useState<User | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [dbLoading, setDbLoading] = useState(false);
  const syncedClerkIdRef = useRef<string | null>(null);

  // Safe wrapper to get latest session JWT token
  const fetchSessionToken = useCallback(async (): Promise<string | null> => {
    if (!isSignedIn) return null;
    try {
      const jwt = await getClerkToken();
      setSessionToken(jwt || null);
      return jwt || null;
    } catch (err) {
      sanitizeLog('Failed to retrieve active session token', err);
      setSessionToken(null);
      return null;
    }
  }, [isSignedIn, getClerkToken]);

  // Sync session & user record when auth state changes
  useEffect(() => {
    let active = true;

    const sync = async () => {
      if (isSignedIn && clerkUser?.id) {
        const isNewUserSync = syncedClerkIdRef.current !== clerkUser.id || !dbUser;
        if (isNewUserSync) {
          setDbLoading(true);
        }

        try {
          await fetchSessionToken();
          const response = await api.syncUser(clerkUser);
          if (active && response.success) {
            setDbUser(response.user);
            syncedClerkIdRef.current = clerkUser.id;
            // Silently register/refresh Expo push token on every login
            registerForPushNotificationsAsync(response.user.id).catch(
              (err) => console.warn('Push token registration failed:', err)
            );
          }
        } catch (error) {
          sanitizeLog('Error syncing Clerk user with Supabase', error);
        } finally {
          if (active && isNewUserSync) {
            setDbLoading(false);
          }
        }
      } else if (!isSignedIn) {
        syncedClerkIdRef.current = null;
        setDbUser(null);
        setSessionToken(null);
        setDbLoading(false);
      }
    };

    if (authLoaded && userLoaded) {
      sync();
    }

    return () => {
      active = false;
    };
  }, [isSignedIn, clerkUser?.id, authLoaded, userLoaded]);

  // Session expiry check interval (runs every 5 minutes to verify token validity)
  useEffect(() => {
    if (!isSignedIn) return;

    const interval = setInterval(async () => {
      const currentToken = await fetchSessionToken();
      if (!currentToken) {
        sanitizeLog('Session token expired or invalidated. Signing out.');
        await signOut();
        setDbUser(null);
        setSessionToken(null);
      }
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [isSignedIn, fetchSessionToken, signOut]);

  const logout = async () => {
    setDbLoading(true);
    try {
      // Clear token for this user before completing sign-out
      try {
        const pushToken = await getExpoPushTokenSafely();
        if (pushToken) {
          await supabase
            .from('device_tokens')
            .delete()
            .eq('token', pushToken);
        }
      } catch (err) {
        console.warn('Failed to clear device push token on logout:', err);
      }

      syncedClerkIdRef.current = null;
      await signOut();
      setDbUser(null);
      setSessionToken(null);
    } catch (error) {
      sanitizeLog('Logout failed', error);
    } finally {
      setDbLoading(false);
    }
  };

  const refreshUser = async () => {
    if (clerkUser) {
      try {
        await fetchSessionToken();
        const response = await api.syncUser(clerkUser);
        if (response.success) {
          setDbUser(response.user);
        }
      } catch (error) {
        sanitizeLog('Failed to refresh user', error);
      }
    }
  };

  const selectRole = async (role: 'farmer' | 'buyer' | null): Promise<{ success: boolean; error?: string }> => {
    if (!dbUser) {
      const errorMsg = 'No authenticated user found';
      sanitizeLog('Failed to set role', errorMsg);
      return { success: false, error: errorMsg };
    }
    setDbLoading(true);
    try {
      const response = await api.updateUserRole(dbUser.id, role, dbUser.id);
      if (response.success) {
        setDbUser(response.user);
        return { success: true };
      } else {
        const errorMsg = (response as any).error || 'Failed to update role';
        sanitizeLog('Failed to set role', errorMsg);
        return { success: false, error: errorMsg };
      }
    } catch (error: any) {
      sanitizeLog('Failed to set role', error);
      throw error;
    } finally {
      setDbLoading(false);
    }
  };

  const clearRole = async () => {
    return await selectRole(null);
  };

  const isLoading = !authLoaded || (isSignedIn && !userLoaded) || dbLoading;
  const token = sessionToken;

  return (
    <AuthContext.Provider 
      value={{ 
        user: dbUser, 
        token, 
        isLoading, 
        logout, 
        refreshUser, 
        selectRole,
        clearRole,
        getToken: fetchSessionToken 
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
