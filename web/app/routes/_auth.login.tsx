import type { FormEvent } from 'react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getCurrentUser, loginUser } from '../api/user';
import { GoogleAuthButton } from '~/components/GoogleAuthButton';
import type { UserRole } from '~/types/user';

export default function LoginPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('learner');

  const loginMutation = useMutation({
    mutationFn: () => loginUser(username, password, role),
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
    loginMutation.mutate();
  }

  return (
    <>
      <h1 className="text-xl font-semibold">Login</h1>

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
            id="login-username"
            type="text"
            className="input input-bordered input-sm w-full"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>

        <div className="form-control">
          <p className="label py-1">
            <span className="label-text">Password</span>
          </p>
          <input
            id="login-password"
            type="password"
            className="input input-bordered input-sm w-full"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        {loginMutation.isError && (
          <div className="alert alert-error px-3 py-2 text-sm">
            <span>
              {loginMutation.error instanceof Error ? loginMutation.error.message : 'Wrong login credentials'}
            </span>
          </div>
        )}

        <div className="pt-2">
          <button type="submit" className="btn btn-sm btn-primary w-full" disabled={loginMutation.isPending}>
            {loginMutation.isPending && <span className="loading loading-spinner loading-sm"></span>}
            Login
          </button>
        </div>
      </form>

      <div className="divider py-2 text-xs">OR</div>

      <GoogleAuthButton mode="login" role={role} />

      <p className="mt-6 text-center text-sm">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="link-primary link">
          Sign up
        </Link>
      </p>
    </>
  );
}
