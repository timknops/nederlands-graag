import React, { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router';

type LessonProgress = {
  lesson_id: number;
  lesson_title: string;
  progress: number;
  completed: boolean;
  completed_at: string | null;
};

type UserProfile = {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  language_level: string;
  interface_language: string;
  native_language: string;
  lesson_progress: LessonProgress[];
};

type Tab = 'profile' | 'progress';

const LANGUAGE_OPTIONS = [
  { value: 'en', label: 'English' },
  { value: 'nl', label: 'Dutch' },
  { value: 'ua', label: 'Ukrainian' },
];

const LEVEL_OPTIONS = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((value) => ({
  value,
  label: value,
}));

const ProfilePage: React.FC = () => {
  const { userId } = useParams<{ userId: string }>(); // /profile/:userId

  const [activeTab, setActiveTab] = useState<Tab>('profile');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [form, setForm] = useState<UserProfile | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notificationsMuted, setNotificationsMuted] = useState(false);

  // validate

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

  // fetch data
  useEffect(() => {
    if (!userId) {
      setLoading(false);
      setLoadError('No user id in URL.');
      return;
    }

    const fetchProfile = async () => {
      try {
        setLoading(true);
        setLoadError(null);
        const resp = await fetch(`http://localhost:8000/api/v1/profile/${userId}`);

        if (!resp.ok) {
          throw new Error(`Failed to load profile (${resp.status})`);
        }
        const data: UserProfile = await resp.json();
        setProfile(data);
        setForm(data);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Failed to load profile.';

        setLoadError(message);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [userId]);

  // event handlers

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

    setErrors((prev) => ({
      ...prev,
      [field]: errorMsg,
    }));
  };

  // save
  const handleSave = async () => {
    if (!form || !profile || !userId) return;

    const newErrors: Record<string, string> = {
      username: validateUsername(form.username),
      email: validateEmail(form.email),
      first_name: validateName('First name', form.first_name),
      last_name: validateName('Last name', form.last_name),
    };

    setErrors(newErrors);

    if (Object.values(newErrors).some((msg) => msg)) return; //abort if validation errors non empty

    try {
      setIsSaving(true);

      const payload = {
        username: form.username,
        email: form.email,
        first_name: form.first_name,
        last_name: form.last_name,
        native_language: form.native_language,
        language_level: form.language_level,
      };

      const resp = await fetch(`http://localhost:8000/api/v1/profile/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!resp.ok) {
        throw new Error(`Failed to save profile (${resp.status})`);
      }

      const updated: UserProfile = await resp.json();
      setProfile(updated);
      setForm(updated);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to save profile.';

      setLoadError(message);
    } finally {
      setIsSaving(false);
    }
  };

  // completed lessosn filter
  const completedLessons = useMemo(() => profile?.lesson_progress.filter((lp) => lp.completed) ?? [], [profile]);

  // initials for pfp
  const initials =
    profile?.username
      ?.split(/[\s._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join('') || '?';

  // render
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-base-200">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  if (loadError || !form || !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-base-200">
        <div className="alert alert-error max-w-md">
          <span>{loadError || 'Profile not found.'}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-base-200 p-8 flex justify-center">
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] gap-8">
        {/* LEFT PANEL */}
        <aside className="card bg-base-100 shadow-md">
          <div className="card-body">
            {/* avatar + name */}
            <div className="flex items-center gap-4 mb-4">
              <div className="avatar">
                <div className="w-20 rounded-full ring ring-primary ring-offset-base-100 ring-offset-2 flex items-center justify-center text-xl font-bold">
                  {initials}
                </div>
              </div>
              <div className="text-sm">
                <div className="font-semibold text-base">{profile.username}</div>
                <div className="opacity-70 text-xs">{profile.email}</div>
              </div>
            </div>

            <div className="border-t border-base-300 my-4" />

            {/* nav buttons */}
            <div className="flex flex-col gap-2 text-sm">
              <button
                type="button"
                className={`btn btn-sm justify-between ${activeTab === 'profile' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setActiveTab('profile')}
              >
                <span>My profile</span>
                <span className="text-lg">&gt;</span>
              </button>

              <button
                type="button"
                className={`btn btn-sm justify-between ${activeTab === 'progress' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setActiveTab('progress')}
              >
                <span>Profile progress</span>
                <span className="text-lg">&gt;</span>
              </button>
            </div>

            {/* notification row */}
            <div className="mt-6 flex items-center justify-between text-sm">
              <span>Notification</span>
              <label className="label cursor-pointer gap-2">
                <span className="label-text text-xs opacity-70">{notificationsMuted ? 'Active' : 'Muted'}</span>
                <input
                  type="checkbox"
                  className="toggle toggle-sm"
                  checked={notificationsMuted}
                  onChange={(e) => setNotificationsMuted(e.target.checked)}
                />
              </label>
            </div>
          </div>
        </aside>

        {/* RIGHT PANEL */}
        <main className="card bg-base-100 shadow-md">
          <div className="card-body">
            {activeTab === 'profile' ? (
              // ---------------- MY PROFILE TAB ----------------
              <section className="space-y-4">
                <h2 className="text-lg font-semibold mb-2">My profile</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  {/* Username */}
                  <div>
                    <p className="label py-1">
                      <span className="label-text">Username</span>
                    </p>
                    <input
                      type="text"
                      className={`input input-bordered input-sm w-full ${errors.username ? 'input-error' : ''}`}
                      value={form.username}
                      onChange={(e) => updateField('username', e.target.value)}
                    />
                    {errors.username && <p className="mt-1 text-xs text-error">{errors.username}</p>}
                  </div>

                  {/* Email */}
                  <div>
                    <p className="label py-1">
                      <span className="label-text">Email</span>
                    </p>
                    <input
                      type="email"
                      className={`input input-bordered input-sm w-full ${errors.email ? 'input-error' : ''}`}
                      value={form.email}
                      onChange={(e) => updateField('email', e.target.value)}
                    />
                    {errors.email && <p className="mt-1 text-xs text-error">{errors.email}</p>}
                  </div>

                  {/* First name */}
                  <div>
                    <p className="label py-1">
                      <span className="label-text">First name</span>
                    </p>
                    <input
                      type="text"
                      className={`input input-bordered input-sm w-full ${errors.first_name ? 'input-error' : ''}`}
                      value={form.first_name}
                      onChange={(e) => updateField('first_name', e.target.value)}
                    />
                    {errors.first_name && <p className="mt-1 text-xs text-error">{errors.first_name}</p>}
                  </div>

                  {/* Last name */}
                  <div>
                    <p className="label py-1">
                      <span className="label-text">Last name</span>
                    </p>
                    <input
                      type="text"
                      className={`input input-bordered input-sm w-full ${errors.last_name ? 'input-error' : ''}`}
                      value={form.last_name}
                      onChange={(e) => updateField('last_name', e.target.value)}
                    />
                    {errors.last_name && <p className="mt-1 text-xs text-error">{errors.last_name}</p>}
                  </div>

                  {/* Native language */}
                  <div>
                    <p className="label py-1">
                      <span className="label-text">Native language</span>
                    </p>
                    <select
                      className="select select-bordered select-sm w-full"
                      value={form.native_language}
                      onChange={(e) => updateField('native_language', e.target.value)}
                    >
                      {LANGUAGE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Language level */}
                  <div>
                    <p className="label py-1">
                      <span className="label-text">Language level</span>
                    </p>
                    <select
                      className="select select-bordered select-sm w-full"
                      value={form.language_level}
                      onChange={(e) => updateField('language_level', e.target.value)}
                    >
                      {LEVEL_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="card-actions justify-end pt-4">
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    disabled={!hasChanges || hasValidationErrors || isSaving}
                    onClick={handleSave}
                  >
                    {isSaving ? (
                      <>
                        <span className="loading loading-spinner loading-xs mr-2" />
                        Saving…
                      </>
                    ) : (
                      'Save profile'
                    )}
                  </button>
                </div>
              </section>
            ) : (
              // ---------------- PROFILE PROGRESS TAB ----------------
              <section className="space-y-6">
                <h2 className="text-lg font-semibold mb-2">Profile progress</h2>

                {/* Completed lessons */}
                <div className="card bg-base-200 shadow-sm">
                  <div className="card-body py-4">
                    <h3 className="font-semibold mb-2 text-sm">Completed lessons</h3>
                    {completedLessons.length === 0 ? (
                      <p className="text-sm opacity-70">You haven`&apos;`t completed any lessons yet.</p>
                    ) : (
                      <div className="space-y-1 max-h-64 overflow-auto">
                        {completedLessons.map((lp) => (
                          <div
                            key={lp.lesson_id}
                            className="flex justify-between items-center text-sm bg-base-100 px-3 py-2 rounded-md"
                          >
                            <span>{lp.lesson_title}</span>
                            <span className="badge badge-success badge-sm">{lp.progress}%</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Badges */}
                <div className="card bg-base-200 shadow-sm">
                  <div className="card-body py-4">
                    <h3 className="font-semibold mb-2 text-sm">Badges</h3>
                    <p className="text-sm opacity-70">
                      You don`&apos;`t have any badges yet. Keep learning to unlock your first badge!
                    </p>
                  </div>
                </div>
              </section>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default ProfilePage;
