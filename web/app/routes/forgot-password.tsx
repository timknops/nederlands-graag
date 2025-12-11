import { useState, type FormEvent } from 'react';
import { requestPasswordReset } from '../lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus(null);
    setError(null);
    setLoading(true);

    try {
      await requestPasswordReset(email);
      setStatus('If this email is registered, a reset link has been sent.');
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Something went wrong while requesting a reset link.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-base-200 flex min-h-screen items-center justify-center">
      <div className="bg-base-100 mx-4 w-full max-w-md p-8 shadow-lg">
        <h1 className="text-base-content mb-4 text-2xl font-semibold">Wachtwoord vergeten</h1>

        <p className="mb-4 text-sm">
          Enter your email address. If it is registered with us, you will receive an email with a link to reset your
          password.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="form-control">
            <label className="label" htmlFor="forgot-email">
              <span className="label-text text-xs">E-mail</span>
            </label>
            <input
              id="forgot-email"
              type="email"
              className="input input-bordered input-sm bg-base-100 w-full"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {status && (
            <div className="alert alert-success px-3 py-2 text-xs">
              <span>{status}</span>
            </div>
          )}

          {error && (
            <div className="alert alert-error px-3 py-2 text-xs">
              <span>{error}</span>
            </div>
          )}

          <div className="form-control mt-2">
            <button
              type="submit"
              className={`btn btn-sm btn-neutral w-full ${loading ? 'loading' : ''}`}
              disabled={loading}
            >
              Send reset link
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
