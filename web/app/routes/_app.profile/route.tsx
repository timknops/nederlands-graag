import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { CurrentUser, ProfileTab, ProfileUpdatePayload, UserProfile } from '~/types/profile';
import { LANGUAGE_LEVELS } from '~/types/curriculum';

import ProfileSidebar from './ProfileSidebar';
import ProfileForm from './ProfileForm';
import ProgressTab from './ProgressTab';
import NotificationTab from './NotificationTab';

import { profileApi } from '~/api/profile';
import { currentUserQueryOptions } from '~/api/user';

const LANGUAGE_OPTIONS = [
  { value: 'en', label: 'English' },
  { value: 'nl', label: 'Dutch' },
  { value: 'ua', label: 'Ukrainian' },
];

const LEVEL_OPTIONS = LANGUAGE_LEVELS.map((value) => ({ value, label: value }));

export type ProfileEditableField =
  | 'username'
  | 'email'
  | 'first_name'
  | 'last_name'
  | 'native_language'
  | 'language_level'
  | 'learning_goals';

export type ProfileEditableValue = string | string[];

const ProfilePage: React.FC = () => {
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<ProfileTab>('profile');
  const [form, setForm] = useState<UserProfile | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: me, isLoading: meLoading, error: meError } = useQuery(currentUserQueryOptions);

  const validateUsername = (value: string): string => {
    if (!value.trim()) return 'Username is required.';
    if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(value)) {
      return 'Username must start with a letter and contain only letters, numbers or _.';
    }
    return '';
  };

  const validateEmail = (value: string): string => {
    if (!value.trim()) return 'Email is required.';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) return 'Please enter a valid email address.';
    return '';
  };

  const validateName = (fieldLabel: string, value: string): string => {
    if (/\d/.test(value)) return `${fieldLabel} cannot contain numbers.`;
    return '';
  };

  const hasValidationErrors = useMemo(() => Object.values(errors).some((msg) => msg), [errors]);

  const {
    data: profile,
    isLoading: profileLoading,
    error: profileError,
  } = useQuery({
    queryKey: ['profile', 'me'],
    queryFn: profileApi.get,
    enabled: !!me,
  });

  React.useEffect(() => {
    if (profile) setForm(profile);
  }, [profile]);

  const { data: reminderSettings } = useQuery({
    queryKey: ['reminders', 'me'],
    queryFn: profileApi.getReminders,
    enabled: !!me,
  });

  const remindersEnabled = reminderSettings?.enabled ?? false;

  const { data: reminderHistory = [] } = useQuery({
    queryKey: ['reminders', 'history'],
    queryFn: profileApi.getReminderHistory,
    enabled: !!me && activeTab === 'notifications',
  });

  const remindersMutation = useMutation({
    mutationFn: (enabled: boolean) => profileApi.updateReminders({ enabled }),
    onSuccess: (data) => {
      queryClient.setQueryData(['reminders', 'me'], data);
      queryClient.invalidateQueries({ queryKey: ['reminders', 'history'] });
    },
  });

  const hasChanges = useMemo(() => {
    if (!profile || !form) return false;
    return (
      profile.username !== form.username ||
      profile.email !== form.email ||
      profile.first_name !== form.first_name ||
      profile.last_name !== form.last_name ||
      profile.native_language !== form.native_language ||
      profile.language_level !== form.language_level ||
      JSON.stringify(profile.learning_goals ?? []) !== JSON.stringify(form.learning_goals ?? [])
    );
  }, [profile, form]);

  const saveMutation = useMutation({
    mutationFn: (payload: ProfileUpdatePayload) => profileApi.update(payload),
    onSuccess: (updated) => {
      setForm(updated);
      queryClient.setQueryData(['profile', 'me'], updated);

      queryClient.setQueryData<CurrentUser>(['currentUser'], (prev) =>
        prev ? { ...prev, username: updated.username, email: updated.email } : prev
      );
    },
  });

  const updateField = (field: ProfileEditableField, value: ProfileEditableValue) => {
    if (!form) return;

    const updated: UserProfile = { ...form, [field]: value } as UserProfile;
    setForm(updated);

    if (typeof value !== 'string') return;

    let errorMsg = '';
    switch (field) {
      case 'username':
        errorMsg = validateUsername(value);
        break;
      case 'email':
        errorMsg = validateEmail(value);
        break;
      case 'first_name':
        errorMsg = validateName('First name', value);
        break;
      case 'last_name':
        errorMsg = validateName('Last name', value);
        break;
    }

    setErrors((prev) => ({ ...prev, [field]: errorMsg }));
  };

  const handleSave = () => {
    if (!form || !profile) return;

    const newErrors: Record<string, string> = {
      username: validateUsername(form.username),
      email: validateEmail(form.email),
      first_name: validateName('First name', form.first_name),
      last_name: validateName('Last name', form.last_name),
    };

    setErrors(newErrors);
    if (Object.values(newErrors).some((msg) => msg)) return;

    const payload: ProfileUpdatePayload = {
      username: form.username,
      email: form.email,
      first_name: form.first_name,
      last_name: form.last_name,
      native_language: form.native_language,
      language_level: form.language_level,
      learning_goals: form.learning_goals ?? [],
    };

    saveMutation.mutate(payload);
  };

  const completedLessons = useMemo(() => profile?.lesson_progress.filter((lp) => lp.completed) ?? [], [profile]);

  const initials =
    form?.username
      ?.split(/[\s._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join('') || '?';

  if (meLoading || profileLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  const meErrorMessage = meError instanceof Error ? meError.message : meError ? 'Failed to load user.' : null;
  const profileErrorMessage =
    profileError instanceof Error ? profileError.message : profileError ? 'Failed to load profile.' : null;

  if (meErrorMessage || profileErrorMessage || !me || !profile || !form) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="alert alert-error max-w-md">
          <span>{meErrorMessage || profileErrorMessage || 'Profile not found.'}</span>
        </div>
      </div>
    );
  }

  const saveErrorMessage = saveMutation.error instanceof Error ? saveMutation.error.message : null;
  const canSave = hasChanges && !hasValidationErrors && !saveMutation.isPending;

  return (
    <div className="flex flex-1 justify-center">
      <div className="grid w-full max-w-6xl grid-cols-1 gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
        <ProfileSidebar profile={form} initials={initials} activeTab={activeTab} onTabChange={setActiveTab} />

        <main className="card bg-base-200 ring-base-300 ring-2">
          <div className="card-body">
            {saveErrorMessage && (
              <div className="alert alert-error mb-4">
                <span>{saveErrorMessage}</span>
              </div>
            )}

            {activeTab === 'profile' ? (
              <ProfileForm
                form={form}
                errors={errors}
                languageOptions={LANGUAGE_OPTIONS}
                levelOptions={LEVEL_OPTIONS}
                onChangeField={updateField}
                onSave={handleSave}
                isSaving={saveMutation.isPending}
                canSave={canSave}
              />
            ) : activeTab === 'progress' ? (
              <ProgressTab completedLessons={completedLessons} />
            ) : (
              <NotificationTab
                enabled={remindersEnabled}
                onToggle={(enabled) => remindersMutation.mutate(enabled)}
                history={reminderHistory}
                isSaving={remindersMutation.isPending}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default ProfilePage;
