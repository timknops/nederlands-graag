import React, { useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { ProfileTab, ProfileUpdatePayload, UserProfile } from '~/types/profile';
import { LANGUAGE_LEVELS } from '~/types/curriculum';
import ProfileSidebar from './ProfileSidebar';
import ProfileForm from './ProfileForm';
import ProgressTab from './ProgressTab';
import { profileApi } from '~/api/profile';

const LANGUAGE_OPTIONS = [
  { value: 'en', label: 'English' },
  { value: 'nl', label: 'Dutch' },
  { value: 'ua', label: 'Ukrainian' },
];

const LEVEL_OPTIONS = LANGUAGE_LEVELS.map((value) => ({ value, label: value }));

const ProfilePage: React.FC = () => {
  const { userId } = useParams<{ userId: string }>();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<ProfileTab>('profile');
  const [form, setForm] = useState<UserProfile | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notificationsMuted, setNotificationsMuted] = useState(false);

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
    isLoading,
    error,
  } = useQuery({
    queryKey: ['profile', userId],
    queryFn: () => profileApi.get(userId!),
    enabled: !!userId,
  });

  React.useEffect(() => {
    if (profile) setForm(profile);
  }, [profile]);

  const hasChanges = useMemo(() => {
    if (!profile || !form) return false;
    return (
      profile.username !== form.username ||
      profile.email !== form.email ||
      profile.first_name !== form.first_name ||
      profile.last_name !== form.last_name ||
      profile.native_language !== form.native_language ||
      profile.language_level !== form.language_level
    );
  }, [profile, form]);

  const saveMutation = useMutation({
    mutationFn: (payload: ProfileUpdatePayload) => profileApi.update(userId!, payload),
    onSuccess: (updated) => {
      setForm(updated);
      queryClient.setQueryData(['profile', userId], updated);
    },
  });

  const updateField = (field: keyof UserProfile, value: string) => {
    if (!form) return;

    const updated: UserProfile = { ...form, [field]: value };
    setForm(updated);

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
    if (!form || !profile || !userId) return;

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
    };

    saveMutation.mutate(payload);
  };

  const completedLessons = useMemo(() => profile?.lesson_progress.filter((lp) => lp.completed) ?? [], [profile]);

  const initials =
    profile?.username
      ?.split(/[\s._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join('') || '?';

  // ----- Render: loading / error -----
  if (isLoading) {
    return (
      <div className="bg-base-200 flex min-h-screen items-center justify-center">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  const errorMessage = error instanceof Error ? error.message : error ? 'Failed to load profile.' : null;

  if (errorMessage || !profile || !form) {
    return (
      <div className="bg-base-200 flex min-h-screen items-center justify-center">
        <div className="alert alert-error max-w-md">
          <span>{errorMessage || 'Profile not found.'}</span>
        </div>
      </div>
    );
  }

  // optional: show save error somewhere (uses mutation error)
  const saveErrorMessage = saveMutation.error instanceof Error ? saveMutation.error.message : null;

  const canSave = hasChanges && !hasValidationErrors && !saveMutation.isPending;

  return (
    <div className="bg-base-200 flex min-h-screen justify-center p-8">
      <div className="grid w-full max-w-6xl grid-cols-1 gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
        <ProfileSidebar
          profile={profile}
          initials={initials}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          notificationsMuted={notificationsMuted}
          onToggleNotifications={setNotificationsMuted}
        />

        <main className="card bg-base-100 shadow-md">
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
            ) : (
              <ProgressTab completedLessons={completedLessons} />
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default ProfilePage;
