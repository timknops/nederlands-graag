import React from 'react';

import type { UserProfile } from '~/types/profile';
import LearningGoalsEditor from './LearningGoalsEditor';

type Option = { value: string; label: string };

export type ProfileEditableField =
  | 'username'
  | 'email'
  | 'first_name'
  | 'last_name'
  | 'native_language'
  | 'language_level'
  | 'learning_goals';

export type ProfileEditableValue = string | string[];

type ProfileProps = {
  form: UserProfile;
  errors: Record<string, string>;
  languageOptions: Option[];
  levelOptions: Option[];
  onChangeField: (field: ProfileEditableField, value: ProfileEditableValue) => void;
  onSave: () => void;
  isSaving: boolean;
  canSave: boolean;
};

const ProfileForm: React.FC<ProfileProps> = ({
  form,
  errors,
  languageOptions,
  levelOptions,
  onChangeField,
  onSave,
  isSaving,
  canSave,
}) => {
  return (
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
          <LearningGoalsEditor
            goals={form.learning_goals ?? []}
            onChange={(next) => onChangeField('learning_goals', next)}
          />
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
  );
};

export default ProfileForm;
