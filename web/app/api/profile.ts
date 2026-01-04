import { apiFetch } from '~/lib/api';
import type { ProfileUpdatePayload, UserProfile } from '~/types/profile';

export const profileApi = {
  get: (userId: string) => apiFetch<UserProfile>(`/profile/${userId}`),

  update: (userId: string, payload: ProfileUpdatePayload) =>
    apiFetch<UserProfile>(`/profile/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
};
