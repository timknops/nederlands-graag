import type { FormEvent } from 'react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getCurrentUser, loginUser } from '../api/user';
import { GoogleAuthButton } from '~/components/GoogleAuthButton';

export default function LoginPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const loginMutation = useMutation({
    mutationFn: () => loginUser(username, password),
    onSuccess: async () => {
      queryClient.clear();
      await queryClient.fetchQuery({
        queryKey: ['currentUser'],
        queryFn: getCurrentUser,
        retry: false,
      });
      navigate('/onboarding', { replace: true });
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    loginMutation.mutate();
  }

  return (
    <>
      <h1 className="card-title text-2xl">Login</h1>

      <div className="bg-base-200 rounded-box mt-4 w-full p-8">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="form-control mt-2">
            <label className="label" htmlFor="login-username">
              <span className="label-text text-xs">Username</span>
            </label>
            <input
              id="login-username"
              type="text"
              className="input input-bordered input-sm bg-base-100 w-full"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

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

          {loginMutation.isError && (
            <div className="alert alert-error mt-2 px-2 py-1 text-xs">
              <span>
                {loginMutation.error instanceof Error ? loginMutation.error.message : 'Wrong login credentials'}
              </span>
            </div>
          )}

          <div className="card-actions mt-4 justify-end">
            <button type="submit" className="btn btn-sm btn-primary" disabled={loginMutation.isPending}>
              {loginMutation.isPending && <span className="loading loading-spinner loading-sm"></span>}
              Login
            </button>
          </div>
        </form>

        <div className="divider py-4">OR</div>

        <GoogleAuthButton mode="login" />

        <div className="mt-4 text-center text-xs">
          <p>Or sign up using</p>
          <Link to="/register" className="link-primary link mt-1 inline-block text-xs">
            Sign up
          </Link>
        </div>
      </div>
    </>
  );
}
