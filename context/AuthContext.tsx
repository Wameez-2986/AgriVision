import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth as useClerkAuth, useUser as useClerkUser } from '@clerk/clerk-expo';
import { api } from '../services/api';
import { registerForPushNotificationsAsync } from '../services/notificationService';
import * as Notifications from 'expo-notifications';
import { supabase } from '../services/supabaseClient';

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
  selectRole: (role: 'farmer' | 'buyer') => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { userId, isSignedIn, isLoaded: authLoaded, signOut } = useClerkAuth();
  const { user: clerkUser, isLoaded: userLoaded } = useClerkUser();
  const [dbUser, setDbUser] = useState<User | null>(null);
  const [dbLoading, setDbLoading] = useState(false);

  useEffect(() => {
    let active = true;

    const sync = async () => {
      if (isSignedIn && clerkUser) {
        setDbLoading(true);
        try {
          const response = await api.syncUser(clerkUser);
          if (active && response.success) {
            setDbUser(response.user);
            // Silently register/refresh Expo push token on every login
            registerForPushNotificationsAsync(response.user.id).catch(
              (err) => console.warn('Push token registration failed:', err)
            );
          }
        } catch (error) {
          console.error('Error syncing Clerk user with Supabase:', error);
        } finally {
          if (active) setDbLoading(false);
        }
      } else if (!isSignedIn) {
        setDbUser(null);
      }
    };

    if (authLoaded && userLoaded) {
      sync();
    }

    return () => {
      active = false;
    };
  }, [isSignedIn, clerkUser, authLoaded, userLoaded]);

  const logout = async () => {
    setDbLoading(true);
    try {
      // Clear token for this user before completing sign-out
      try {
        const tokenData = await Notifications.getExpoPushTokenAsync({
          projectId: '32030d11-d1fc-4205-891c-76b5494d0d6c',
        });
        if (tokenData?.data) {
          await supabase
            .from('device_tokens')
            .delete()
            .eq('token', tokenData.data);
        }
      } catch (err) {
        console.warn('Failed to clear device push token on logout:', err);
      }

      await signOut();
      setDbUser(null);
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      setDbLoading(false);
    }
  };

  const refreshUser = async () => {
    if (clerkUser) {
      setDbLoading(true);
      try {
        const response = await api.syncUser(clerkUser);
        if (response.success) {
          setDbUser(response.user);
        }
      } catch (error) {
        console.error('Failed to refresh user:', error);
      } finally {
        setDbLoading(false);
      }
    }
  };

  const selectRole = async (role: 'farmer' | 'buyer') => {
    if (dbUser) {
      setDbLoading(true);
      try {
        const response = await api.updateUserRole(dbUser.id, role);
        if (response.success) {
          setDbUser(response.user);
        }
      } catch (error) {
        console.error('Failed to set role:', error);
      } finally {
        setDbLoading(false);
      }
    }
  };

  const isLoading = !authLoaded || (isSignedIn && !userLoaded) || dbLoading;
  const token = isSignedIn ? userId : null;

  return (
    <AuthContext.Provider value={{ user: dbUser, token, isLoading, logout, refreshUser, selectRole }}>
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
