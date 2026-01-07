import { useState } from 'react';
import type { OnboardingData } from '~/types/onboarding';

type TeacherPermissionProps = {
  data: OnboardingData;
  setData: (data: OnboardingData) => void;
};

export default function TeacherPermission({ data, setData }: TeacherPermissionProps) {
  const [emailInput, setEmailInput] = useState(''); // current input
  const [error, setError] = useState(''); // validation error

  const teacherEmails = data.teacherEmails ?? [];

  // simple email validation
  function isValidEmail(email: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  // toggle permission
  function togglePermission(allowed: boolean) {
    setData({ ...data, teacherPermission: allowed, teacherEmails: allowed ? teacherEmails : [] });

    setEmailInput('');
    setError('');
  }

  // add email to list
  function addEmail() {
    if (!isValidEmail(emailInput)) {
      setError('Please enter a valid email address');
      return;
    }

    if (teacherEmails.includes(emailInput)) {
      setError('This email is already added');
      return;
    }

    setData({ ...data, teacherEmails: [...teacherEmails, emailInput] });

    setEmailInput('');
    setError('');
  }

  // remove email
  function removeEmail(email: string) {
    setData({
      ...data,
      teacherEmails: teacherEmails.filter((e) => e !== email),
    });
  }

  return (
    <>
      <h2 className="card-title mb-4 text-2xl">Teacher feedback</h2>

      <p className="mb-4">Would you like to allow teachers to view your exercises and give feedback?</p>

      <div className="mb-4 flex gap-6">
        <label className="label max-w-md cursor-pointer justify-between">
          <span className="label-text">Allow teacher feedback</span>
          <input
            type="checkbox"
            className="toggle toggle-primary"
            checked={data.teacherPermission}
            onChange={(e) => togglePermission(e.target.checked)}
          />
        </label>
      </div>

      {/* Email input */}
      {data.teacherPermission && (
        <div className="flex max-w-md flex-col gap-2">
          <div className="flex gap-2">
            <input
              type="email"
              className={`input input-bordered flex-1 ${error ? 'input-error' : ''}`}
              placeholder="teacher@example.com"
              value={emailInput}
              onChange={(e) => {
                setEmailInput(e.target.value);
                setError('');
              }}
            />

            <button type="button" className="btn btn-primary" onClick={addEmail} disabled={!emailInput}>
              Add
            </button>
          </div>

          {error && (
            <div className="alert alert-error mt-2">
              <span>{error}</span>
            </div>
          )}

          {/* Email badge */}
          <div className="mt-2 flex flex-wrap gap-2">
            {teacherEmails.map((email) => (
              <span
                key={email}
                className="badge flex items-center gap-1 border border-green-300 bg-green-100 text-green-800"
              >
                {email}
                <button type="button" className="btn btn-xs btn-circle btn-ghost" onClick={() => removeEmail(email)}>
                  X
                </button>
              </span>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
