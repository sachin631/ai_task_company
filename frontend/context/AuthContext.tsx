'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export interface UserInfo {
  userId: string;
  name: string;
  email: string;
  avatar: string;
  isPremium: boolean;
}

interface AuthContextType {
  user: UserInfo | null;
  token: string | null;
  isLoading: boolean;
  login: (token: string, user: UserInfo) => void;
  logout: () => void;
  upgradeToPremium: (newToken: string) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [localUser, setLocalUser] = useState<UserInfo | null>(null);
  const [isLocalLoading, setIsLocalLoading] = useState(true);

  useEffect(() => {
    // Restore session from localStorage layout-hydration safe
    const savedToken = localStorage.getItem('ai_chat_token');
    const savedUser = localStorage.getItem('ai_chat_user');
    if (savedToken && savedUser) {
      try {
        const parsed = JSON.parse(savedUser) as UserInfo;
        setToken(savedToken);
        setLocalUser(parsed);
      } catch {
        localStorage.removeItem('ai_chat_token');
        localStorage.removeItem('ai_chat_user');
      }
    }
    setIsLocalLoading(false);
  }, []);

  // TanStack Query for verifying `/auth/me` profile details
  const { data, isLoading: isQueryLoading } = useQuery({
    queryKey: ['authProfile', token],
    queryFn: () => api.get<{ success: boolean; user: UserInfo }>('/auth/me'),
    enabled: !!token,
    retry: false,
    staleTime: 60 * 1000,
  });

  const user = data?.success ? data.user : localUser;
  const isLoading = isLocalLoading || (!!token && isQueryLoading && !localUser);

  const login = useCallback((newToken: string, newUser: UserInfo) => {
    localStorage.setItem('ai_chat_token', newToken);
    localStorage.setItem('ai_chat_user', JSON.stringify(newUser));
    setToken(newToken);
    setLocalUser(newUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('ai_chat_token');
    localStorage.removeItem('ai_chat_user');
    setToken(null);
    setLocalUser(null);
  }, []);

  const upgradeToPremium = useCallback((newToken: string) => {
    if (!user) return;
    const updatedUser = { ...user, isPremium: true };
    localStorage.setItem('ai_chat_token', newToken);
    localStorage.setItem('ai_chat_user', JSON.stringify(updatedUser));
    setToken(newToken);
    setLocalUser(updatedUser);
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, logout, upgradeToPremium }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
