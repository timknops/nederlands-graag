import { apiFetch } from '../lib/api';
import type { Me } from '~/types/user';

export async function registerUser(username: string, email: string, password: string, confirmPassword: string) {
  return apiFetch<{ detail: string; username?: string }>('/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ username, email, password1: password, password2: confirmPassword }),
  });
}

export async function loginUser(username: string, password: string) {
  return apiFetch<{ detail: string }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export async function getCurrentUser() {
  return apiFetch<Me>('/auth/me', {
    method: 'GET',
    credentials: 'include',
  });
}

export async function logoutUser() {
  return apiFetch<{ detail: string }>('/auth/logout', { method: 'POST' });
}
export async function getOnboardingStatus() {
  return apiFetch<{ completed: boolean }>('/auth/onboarding/status', {
    method: 'GET',
    credentials: 'include',
  });
}
