import React, { createContext, useContext } from 'react';
import { currentUserQueryOptions, logoutUser } from './api/user';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Me } from '~/types/user';

type AuthContextValue = {
  user: Me | undefined;
  loading: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const { data: user, isLoading: loading, refetch } = useQuery(currentUserQueryOptions);

  async function refreshUser() {
    await refetch();
  }

  async function logout() {
    await logoutUser();
    queryClient.clear();
  }

  return <AuthContext.Provider value={{ user, loading, refreshUser, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
