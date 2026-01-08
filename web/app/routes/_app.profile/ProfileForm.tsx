import React, { useMemo, useState } from 'react';

import type { UserProfile } from '~/types/profile';
import type { ProfileEditableField, ProfileEditableValue } from './route'; // <-- pas aan als jouw file anders heet

type Option = { value: string; label: string };

type Props = {
  form: UserProfile;
  errors: Record<string, string>;
  languageOptions: Option[];
  levelOptions: Option[];
  onChangeField: (field: ProfileEditableField, value: ProfileEditableValue) => void;
  onSave: () => void;
  isSaving: boolean;
  canSave: boolean;
};

const GOAL_OPTIONS = [
  'Daily conversation',
  'Work communication',
  'Study / university',
  'Writing improvement',
  'NT2 exam preparation',
] as const;

const ProfileForm: React.FC<Props> = ({
  form,
  errors,
  languageOptions,
  levelOptions,
  onChangeField,
  onSave,
  isSaving,
  canSave,
}) => {
  const [isGoalsModalOpen, setIsGoalsModalOpen] = useState(false);

  const learningGoals = useMemo(() => form.learning_goals ?? [], [form.learning_goals]);

  const toggleGoal = (goal: string) => {
    const updatedGoals = learningGoals.includes(goal)
      ? learningGoals.filter((g) => g !== goal)
      : [...learningGoals, goal];

    onChangeField('learning_goals', updatedGoals);
  };

  return (
    <>
      <section className="flex min-h-[520px] flex-col">
        <div className="space-y-4">
          <h2 className="mb-2 text-lg font-semibold">My profile</h2>

          <div className="grid grid-cols-1 gap-4 text-sm md:grid-cols-2">
            {/* Username */}
            <div>
              <p className="label py-1">
                <span className="label-text">Username</span>
              </p>
              <input
                type="text"
                className={`input input-bordered input-sm w-full ${errors.username ? 'input-error' : ''}`}
                value={form.username}
                onChange={(e) => onChangeField('username', e.target.value)}
              />
              {errors.username && <p className="text-error mt-1 text-xs">{errors.username}</p>}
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
                onChange={(e) => onChangeField('email', e.target.value)}
              />
              {errors.email && <p className="text-error mt-1 text-xs">{errors.email}</p>}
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
                onChange={(e) => onChangeField('first_name', e.target.value)}
              />
              {errors.first_name && <p className="text-error mt-1 text-xs">{errors.first_name}</p>}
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
                onChange={(e) => onChangeField('last_name', e.target.value)}
              />
              {errors.last_name && <p className="text-error mt-1 text-xs">{errors.last_name}</p>}
            </div>

            {/* Native language */}
            <div>
              <p className="label py-1">
                <span className="label-text">Native language</span>
              </p>
              <select
                className="select select-bordered select-sm w-full"
                value={form.native_language}
                onChange={(e) => onChangeField('native_language', e.target.value)}
              >
                {languageOptions.map((opt) => (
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
                onChange={(e) => onChangeField('language_level', e.target.value)}
              >
                {levelOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Learning goals */}
            <div className="md:col-span-2">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-base font-semibold">Learning goals</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {learningGoals.length === 0 ? (
                  <span className="text-sm opacity-70">No learning goals selected.</span>
                ) : (
                  learningGoals.map((goal) => (
                    <span key={goal} className="badge badge-outline px-4 py-3 text-sm">
                      {goal}
                    </span>
                  ))
                )}
              </div>

              {/* Edit button*/}
              <div className="mt-3">
                <button type="button" className="btn btn-sm btn-primary" onClick={() => setIsGoalsModalOpen(true)}>
                  Edit
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Save */}
        <div className="mt-auto flex justify-end pt-6">
          <button type="button" className="btn btn-sm btn-primary" disabled={!canSave} onClick={onSave}>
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

      {/* Goals modal */}
      <dialog className={`modal ${isGoalsModalOpen ? 'modal-open' : ''}`}>
        <div className="modal-box">
          <h3 className="text-lg font-semibold">Edit learning goals</h3>
          <p className="mt-1 text-sm opacity-70">Select / deselect your goals.</p>

          <div className="mt-4 flex flex-col gap-3">
            {GOAL_OPTIONS.map((goal) => (
              <label key={goal} className="label cursor-pointer">
                <span className="label-text">{goal}</span>
                <input
                  type="checkbox"
                  className="checkbox checkbox-primary rounded-full"
                  checked={learningGoals.includes(goal)}
                  onChange={() => toggleGoal(goal)}
                />
              </label>
            ))}
          </div>

          <div className="modal-action">
            <button type="button" className="btn btn-sm btn-primary" onClick={() => setIsGoalsModalOpen(false)}>
              Done
            </button>
          </div>
        </div>

        <form method="dialog" className="modal-backdrop">
          <button onClick={() => setIsGoalsModalOpen(false)}>close</button>
        </form>
      </dialog>
    </>
  );
};

export default ProfileForm;
