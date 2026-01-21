import { apiFetch } from '~/lib/api';
import type { ProfileUpdatePayload, UserProfile } from '~/types/profile';
import type { NotificationHistoryItem } from '~/routes/_app.profile/NotificationTab';

export type ReminderSettings = { enabled: boolean };

export const profileApi = {
  get: () => apiFetch<UserProfile>(`/profile/me`),

  update: (payload: ProfileUpdatePayload) =>
    apiFetch<UserProfile>(`/profile/me`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getReminders: () => apiFetch<ReminderSettings>(`/profile/me/reminders`),

  updateReminders: (payload: ReminderSettings) =>
    apiFetch<ReminderSettings>(`/profile/me/reminders`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getReminderHistory: () => apiFetch<NotificationHistoryItem[]>(`/profile/me/reminders/history`),
};
