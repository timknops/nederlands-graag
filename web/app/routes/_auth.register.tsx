import type { FormEvent } from 'react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getCurrentUser, registerUser } from '../api/user';
import { GoogleAuthButton } from '~/components/GoogleAuthButton';
import type { UserRole } from '~/types/user';

export default function RegisterPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password1, setPassword1] = useState('');
  const [password2, setPassword2] = useState('');
  const [role, setRole] = useState<UserRole>('learner');

  const registerMutation = useMutation({
    mutationFn: () => registerUser(username, email, password1, password2, role),
    onSuccess: async () => {
      queryClient.clear();
      await queryClient.fetchQuery({
        queryKey: ['currentUser'],
        queryFn: getCurrentUser,
        retry: false,
      });

      navigate(role === 'teacher' ? '/teacher/dashboard' : '/onboarding', { replace: true });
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
      <h1 className="text-xl font-semibold">Sign up</h1>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div className="form-control">
          <p className="label py-1">
            <span className="label-text">I am a</span>
          </p>
          <div className="bg-base-200 join w-full rounded-lg p-1">
            <button
              type="button"
              className={`join-item btn btn-sm flex-1 border-0 ${role === 'learner' ? 'btn-primary' : 'bg-transparent'}`}
              onClick={() => setRole('learner')}
            >
              Learner
            </button>
            <button
              type="button"
              className={`join-item btn btn-sm flex-1 border-0 ${role === 'teacher' ? 'btn-primary' : 'bg-transparent'}`}
              onClick={() => setRole('teacher')}
            >
              Teacher
            </button>
          </div>
        </div>

        <div className="form-control">
          <p className="label py-1">
            <span className="label-text">Username</span>
          </p>
          <input
            id="register-username"
            type="text"
            className="input input-bordered input-sm w-full"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>

        <div className="form-control">
          <p className="label py-1">
            <span className="label-text">E-mail</span>
          </p>
          <input
            id="register-email"
            type="email"
            className="input input-bordered input-sm w-full"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="form-control">
          <p className="label py-1">
            <span className="label-text">Password</span>
          </p>
          <input
            id="register-password"
            type="password"
            className="input input-bordered input-sm w-full"
            value={password1}
            onChange={(e) => setPassword1(e.target.value)}
            required
            minLength={8}
          />
        </div>

        <div className="form-control">
          <p className="label py-1">
            <span className="label-text">Confirm Password</span>
          </p>
          <input
            id="register-confirm-password"
            type="password"
            className={`input input-bordered input-sm w-full ${passwordMismatch ? 'input-error' : ''}`}
            value={password2}
            onChange={(e) => setPassword2(e.target.value)}
            required
          />
          {passwordMismatch && <p className="text-error mt-1 text-xs">Passwords do not match</p>}
        </div>

        {registerMutation.isError && (
          <div className="alert alert-error px-3 py-2 text-sm">
            <span>
              {registerMutation.error instanceof Error ? registerMutation.error.message : 'Registration failed'}
            </span>
          </div>
        )}

        <div className="pt-2">
          <button
            type="submit"
            className="btn btn-sm btn-primary w-full"
            disabled={registerMutation.isPending || passwordMismatch}
          >
            {registerMutation.isPending && <span className="loading loading-spinner loading-sm"></span>}
            Sign up
          </button>
        </div>
      </form>

      <div className="divider py-2 text-xs">OR</div>

      <GoogleAuthButton mode="signup" role={role} />

      <p className="mt-6 text-center text-sm">
        Already have an account?{' '}
        <Link to="/login" className="link-primary link">
          Login
        </Link>
      </p>
    </>
  );
}
