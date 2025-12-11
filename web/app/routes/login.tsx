import type { FormEvent } from 'react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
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
      navigate('/profiledemo');
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message || 'Wrong login credentials');
      } else {
        setError('Wrong login credentials');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-base-200 flex min-h-screen items-center justify-center">
      <div className="bg-base-100 mx-4 w-full max-w-5xl p-10 shadow-lg">
        <h1 className="text-base-content mb-8 text-2xl font-semibold">Login</h1>

        <div className="flex justify-center">
          <div className="bg-base-200 w-full max-w-sm p-8">
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email veld */}
              <div className="form-control mt-2">
                <label className="label" htmlFor="login-email">
                  <span className="label-text text-xs">E-mail</span>
                </label>
                <input
                  id="login-email"
                  type="email"
                  className="input input-bordered input-sm bg-base-100 w-full"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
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
                  className="input input-bordered input-sm bg-base-100 w-full"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <div className="flex justify-end">
                <Link to="/forgot-password" className="btn btn-link btn-xs p-0 text-xs no-underline">
                  Forgot password?
                </Link>
              </div>

              {error && (
                <div className="alert alert-error mt-2 px-2 py-1 text-xs">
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
              <div className="mt-2 flex justify-center gap-2">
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
              <Link to="/register" className="link mt-1 inline-block text-xs">
                Sign up
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
