import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import { api } from '../services/api';

interface User {
  id: string;
  fullName: string;
  phoneNumber: string;
  role: 'farmer' | 'buyer';
  isKycComplete: boolean;
  profileImage?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (role: 'farmer' | 'buyer', token: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadSession = async () => {
    try {
      const storedToken = await SecureStore.getItemAsync('user_token');
      if (storedToken) {
        setToken(storedToken);
        const response = await api.me(storedToken);
        if (response.success) {
          setUser(response.user);
        } else {
          await SecureStore.deleteItemAsync('user_token');
        }
      }
    } catch (error) {
      console.error('Failed to load session', error);
    } finally {
      // Allow 1.5s splash visibility minimum
      setTimeout(() => setIsLoading(false), 800);
    }
  };

  useEffect(() => {
    loadSession();
  }, []);

  const login = async (role: 'farmer' | 'buyer', newToken: string) => {
    setIsLoading(true);
    try {
      // Role is encoded in token for mock purposes
      const finalToken = `${newToken}_${role}`;
      await SecureStore.setItemAsync('user_token', finalToken);
      setToken(finalToken);
      const response = await api.me(finalToken);
      if (response.success) {
        setUser(response.user);
      }
    } catch (error) {
      console.error('Login failed', error);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await api.logout();
      await SecureStore.deleteItemAsync('user_token');
      setToken(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshUser = async () => {
    if (token) {
      const response = await api.me(token);
      if (response.success) {
        setUser(response.user);
      }
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, logout, refreshUser }}>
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
