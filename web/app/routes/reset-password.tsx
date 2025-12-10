import { useState, type FormEvent } from 'react';
import { useSearchParams, useNavigate } from 'react-router';
import { confirmPasswordReset } from '../lib/api';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const uid = searchParams.get('uid') ?? '';
  const token = searchParams.get('token') ?? '';

  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const hasParams = !!uid && !!token;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus(null);
    setError(null);

    if (password !== password2) {
      setError('Passwords do not match');
      return;
    }

    if (!hasParams) {
      setError('Link is invalid or incomplete');
      return;
    }

    setLoading(true);

    try {
      await confirmPasswordReset(uid, token, password);
      setStatus('Your password has been successfully changed. You will be redirected to the login page.');
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Could not reset password. The link may be invalid or expired.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-base-200 flex items-center justify-center">
      <div className="bg-base-100 w-full max-w-md mx-4 p-8 shadow-lg">
        <h1 className="text-2xl font-semibold text-base-content mb-4">Nieuw wachtwoord instellen</h1>

        {!hasParams && (
          <div className="alert alert-error mb-4 text-sm">
            <span>This link appears to be invalid. Please request a new reset link.</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="form-control">
            <label className="label" htmlFor="new-password">
              <span className="label-text text-xs">New password</span>
            </label>
            <input
              id="new-password"
              type="password"
              className="input input-bordered input-sm w-full bg-base-100"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="form-control">
            <label className="label" htmlFor="new-password-2">
              <span className="label-text text-xs">Repeat new password</span>
            </label>
            <input
              id="new-password-2"
              type="password"
              className="input input-bordered input-sm w-full bg-base-100"
              value={password2}
              onChange={(e) => setPassword2(e.target.value)}
              required
            />
          </div>

          {status && (
            <div className="alert alert-success py-2 px-3 text-xs">
              <span>{status}</span>
            </div>
          )}

          {error && (
            <div className="alert alert-error py-2 px-3 text-xs">
              <span>{error}</span>
            </div>
          )}

          <div className="form-control mt-2">
            <button
              type="submit"
              className={`btn btn-sm btn-neutral w-full ${loading ? 'loading' : ''}`}
              disabled={loading || !hasParams}
            >
              Save password
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
