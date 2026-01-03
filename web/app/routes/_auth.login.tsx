import type { FormEvent } from 'react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getCurrentUser, loginUser } from '../api/user';

export default function LoginPage() {
  const queryClient = useQueryClient();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const loginMutation = useMutation({
    mutationFn: () => loginUser(username, password),
    onSuccess: async () => {
      await queryClient.fetchQuery({
        queryKey: ['currentUser'],
        queryFn: getCurrentUser,
        retry: false,
      });
    },
  });

  const googleLoginUrl =
    'http://localhost:8000/api/v1/accounts/google/login/?process=login&next=' +
    encodeURIComponent('http://localhost:5173/curriculum');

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
            <button type="submit" className="btn btn-sm btn-neutral" disabled={loginMutation.isPending}>
              {loginMutation.isPending && <span className="loading loading-spinner loading-sm"></span>}
              Login
            </button>
          </div>
        </form>

        <div className="mt-4 text-center text-xs">
          <a className="btn inline-flex items-center gap-2 border-[#e5e5e5] bg-white text-black" href={googleLoginUrl}>
            <svg
              aria-label="Google logo"
              width="16"
              height="16"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 512 512"
            >
              <g>
                <path d="m0 0H512V512H0" fill="#fff"></path>
                <path fill="#34a853" d="M153 292c30 82 118 95 171 60h62v48A192 192 0 0190 341"></path>
                <path fill="#4285f4" d="m386 400a140 175 0 0053-179H260v74h102q-7 37-38 57"></path>
                <path fill="#fbbc02" d="m90 341a208 200 0 010-171l63 49q-12 37 0 73"></path>
                <path fill="#ea4335" d="m153 219c22-69 116-109 179-50l55-54c-78-75-230-72-297 55"></path>
              </g>
            </svg>
            Login with Google
          </a>
        </div>

        <div className="mt-4 text-center text-xs">
          <p>Or sign up using</p>
          <Link to="/register" className="link mt-1 inline-block text-xs">
            Sign up
          </Link>
        </div>
      </div>
    </>
  );
}
