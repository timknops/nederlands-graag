import type { FormEvent } from 'react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loginUser } from '../lib/api';
import { useAuth } from '../auth';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const data = await loginUser(email, password);
      login(data.key);
      navigate('/dashboard');
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message || 'Onjuiste inloggegevens');
      } else {
        setError('Onjuiste inloggegevens');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-base-200 flex items-center justify-center">
      <div className="bg-base-100 w-full max-w-5xl mx-4 p-10 shadow-lg">
        <h1 className="text-2xl font-semibold text-base-content mb-8">Login</h1>

        <div className="flex justify-center">
          <div className="bg-base-200 w-full max-w-sm p-8">
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Username veld – alleen voor design, niet gebruikt */}
              <div className="form-control">
                <label className="label" htmlFor="login-username">
                  <span className="label-text text-xs">Username</span>
                </label>
                <input
                  id="login-username"
                  type="text"
                  className="input input-bordered input-sm w-full bg-base-100"
                  placeholder="(optioneel voor nu)"
                />
              </div>

              {/* Password veld */}
              <div className="form-control">
                <label className="label" htmlFor="login-password">
                  <span className="label-text text-xs">Password</span>
                </label>
                <input
                  id="login-password"
                  type="password"
                  className="input input-bordered input-sm w-full bg-base-100"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <div className="flex justify-end">
                <button type="button" className="btn btn-link btn-xs no-underline text-xs p-0">
                  Forgot password?
                </button>
              </div>

              {/* E-mail veld (wordt echt gebruikt voor login) */}
              <div className="form-control mt-2">
                <label className="label" htmlFor="login-email">
                  <span className="label-text text-xs">E-mail</span>
                </label>
                <input
                  id="login-email"
                  type="email"
                  className="input input-bordered input-sm w-full bg-base-100"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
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
                  Login
                </button>
              </div>
            </form>

            <div className="mt-4 text-center text-xs">
              <p>Or log in using</p>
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

              <p className="mt-6">Or sign up using</p>
              <Link to="/register" className="link text-xs mt-1 inline-block">
                Sign up
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
