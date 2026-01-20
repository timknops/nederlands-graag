import { queryOptions } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';
import type { Me, UserRole } from '~/types/user';

export async function registerUser(
  username: string,
  email: string,
  password: string,
  confirmPassword: string,
  role: UserRole = 'learner'
) {
  return apiFetch<{ detail: string; username?: string }>('/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ username, email, password1: password, password2: confirmPassword, role }),
  });
}

export async function loginUser(username: string, password: string, role: UserRole = 'learner') {
  return apiFetch<{ detail: string }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password, role }),
  });
}

export async function getCurrentUser() {
  return apiFetch<Me>('/auth/me', {
    method: 'GET',
    credentials: 'include',
  });
}

/** Shared query options for current user - use this everywhere to benefit from caching */
export const currentUserQueryOptions = queryOptions({
  queryKey: ['currentUser'],
  queryFn: getCurrentUser,
  staleTime: 5 * 60 * 1000, // 5 minutes - won't refetch if data is younger
  gcTime: 10 * 60 * 1000, // 10 minutes - keep in cache after unmount
  retry: false,
});

export async function logoutUser() {
  return apiFetch<{ detail: string }>('/auth/logout', { method: 'POST' });
}
export async function getOnboardingStatus() {
  return apiFetch<{ completed: boolean }>('/auth/onboarding/status', {
    method: 'GET',
    credentials: 'include',
  });
}
