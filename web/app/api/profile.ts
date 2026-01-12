import { apiFetch } from '~/lib/api';
import type { ProfileUpdatePayload, UserProfile } from '~/types/profile';

export const profileApi = {
  get: () => apiFetch<UserProfile>(`/profile/me`),

  update: (payload: ProfileUpdatePayload) =>
    apiFetch<UserProfile>(`/profile/me`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
};
