import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerUser, loginUser } from '../lib/api';
import { useAuth } from '../auth';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [username, setUsername] = useState(''); // alleen voor UI
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError('Wachtwoorden komen niet overeen');
      return;
    }

    setLoading(true);

    try {
      await registerUser(username, email, password);
      const data = await loginUser(email, password);
      login(data.key);
      navigate('/dashboard');
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message || 'Er ging iets mis tijdens registreren');
      } else {
        setError('Er ging iets mis tijdens registreren');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-base-200 flex items-center justify-center">
      <div className="bg-base-100 w-full max-w-5xl mx-4 p-10 shadow-lg">
        <h1 className="text-2xl font-semibold text-base-content mb-8">Register</h1>

        <div className="flex justify-center">
          {/* grijze register box */}
          <div className="bg-base-200 w-full max-w-sm p-8">
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Username – wordt niet naar backend gestuurd zolang allauth username niet gebruikt */}
              <div className="form-control">
                <label className="label" htmlFor="register-username">
                  <span className="label-text text-xs">Username</span>
                </label>
                <input
                  id="register-username"
                  type="text"
                  className="input input-bordered input-sm w-full bg-base-100"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="(optioneel / alleen UI)"
                />
              </div>

              <div className="form-control">
                <label className="label" htmlFor="register-email">
                  <span className="label-text text-xs">E-mail</span>
                </label>
                <input
                  id="register-email"
                  type="email"
                  className="input input-bordered input-sm w-full bg-base-100"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="form-control">
                <label className="label" htmlFor="register-password">
                  <span className="label-text text-xs">Password</span>
                </label>
                <input
                  id="register-password"
                  type="password"
                  className="input input-bordered input-sm w-full bg-base-100"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                />
              </div>

              <div className="form-control">
                <label className="label" htmlFor="register-confirm-password">
                  <span className="label-text text-xs">Confirm Password</span>
                </label>
                <input
                  id="register-confirm-password"
                  type="password"
                  className="input input-bordered input-sm w-full bg-base-100"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>

              {error && (
                <div className="alert alert-error mt-2 py-1 px-2 text-xs">
                  <span>{error}</span>
                </div>
              )}

              <div className="form-control mt-4">
                <button
                  type="submit"
                  className={`btn btn-sm btn-neutral mx-auto px-8 ${loading ? 'loading' : ''}`}
                  disabled={loading}
                >
                  Sign up
                </button>
              </div>
            </form>

            {/* social rij */}
            <div className="mt-4 text-center text-xs">
              <p>Or Sign Up using</p>
              <div className="flex justify-center gap-2 mt-2">
                <button className="btn btn-xs btn-circle">
                  <span className="text-xs font-bold">f</span>
                </button>
                <button className="btn btn-xs btn-circle">
                  <span className="text-xs font-bold">t</span>
                </button>
                <button className="btn btn-xs btn-circle">
                  <span className="text-xs font-bold">G</span>
                </button>
              </div>

              <p className="mt-6">Already have an account?</p>
              <Link to="/login" className="link text-xs mt-1 inline-block">
                Login
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
