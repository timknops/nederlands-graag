import type { FormEvent } from 'react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getCurrentUser, registerUser } from '../api/user';
import { GoogleAuthButton } from '~/components/GoogleAuthButton';

export default function RegisterPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password1, setPassword1] = useState('');
  const [password2, setPassword2] = useState('');

  const registerMutation = useMutation({
    mutationFn: () => registerUser(username, email, password1, password2),
    onSuccess: async () => {
      queryClient.clear();
      await queryClient.fetchQuery({
        queryKey: ['currentUser'],
        queryFn: getCurrentUser,
        retry: false,
      });

      navigate('/curriculum', { replace: true });
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();

    if (password1 !== password2) {
      registerMutation.reset();
      return;
    }

    registerMutation.mutate();
  }

  const passwordMismatch = password1.length > 0 && password2.length > 0 && password1 !== password2;

  return (
    <>
      <h1 className="card-title text-2xl">Sign up</h1>

      <div className="bg-base-200 rounded-box mt-4 w-full p-8">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="form-control">
            <label className="label" htmlFor="register-username">
              <span className="label-text text-xs">Username</span>
            </label>
            <input
              id="register-username"
              type="text"
              className="input input-bordered input-sm bg-base-100 w-full"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          <div className="form-control">
            <label className="label" htmlFor="register-email">
              <span className="label-text text-xs">E-mail</span>
            </label>
            <input
              id="register-email"
              type="email"
              className="input input-bordered input-sm bg-base-100 w-full"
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
              className="input input-bordered input-sm bg-base-100 w-full"
              value={password1}
              onChange={(e) => setPassword1(e.target.value)}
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
              className="input input-bordered input-sm bg-base-100 w-full"
              value={password2}
              onChange={(e) => setPassword2(e.target.value)}
              required
            />
          </div>

          {(passwordMismatch || registerMutation.isError) && (
            <div className="alert alert-error mt-2 px-2 py-1 text-xs">
              <span>
                {passwordMismatch
                  ? 'Passwords do not match'
                  : registerMutation.error instanceof Error
                    ? registerMutation.error.message
                    : 'Registration failed'}
              </span>
            </div>
          )}

          <div className="card-actions mt-4 justify-end">
            <button
              type="submit"
              className="btn btn-sm btn-primary"
              disabled={registerMutation.isPending || passwordMismatch}
            >
              {registerMutation.isPending && <span className="loading loading-spinner loading-sm"></span>}
              Sign up
            </button>
          </div>
        </form>

        <div className="divider py-4">OR</div>

        <GoogleAuthButton mode="signup" />

        <div className="mt-4 text-center text-xs">
          <p className="mt-6">Already have an account?</p>
          <Link to="/login" className="link-primary link mt-1 inline-block text-xs">
            Login
          </Link>
        </div>
      </div>
    </>
  );
}
