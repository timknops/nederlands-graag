import type { UserRole } from '~/types/user';

type GoogleAuthButtonProps = {
  mode?: 'login' | 'signup';
  role?: UserRole;
};

export function GoogleAuthButton({ mode = 'login', role = 'learner' }: GoogleAuthButtonProps) {
  const apiBase = import.meta.env.DEV ? 'http://localhost:8000/api/v1' : '/api/v1';
  if (!apiBase) {
    throw new Error('Missing VITE_API_BASE_URL. Please configure it for this environment.');
  }
  const googleUrl = `${apiBase}/auth/social/google?role=${role}&process=${mode}`;
  return (
    <div className="text-center">
      <a className="btn border-[#e5e5e5] bg-white text-black" href={googleUrl}>
        <svg aria-label="Google logo" width="16" height="16" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
          <g>
            <path d="m0 0H512V512H0" fill="#fff"></path>
            <path fill="#34a853" d="M153 292c30 82 118 95 171 60h62v48A192 192 0 0190 341"></path>
            <path fill="#4285f4" d="m386 400a140 175 0 0053-179H260v74h102q-7 37-38 57"></path>
            <path fill="#fbbc02" d="m90 341a208 200 0 010-171l63 49q-12 37 0 73"></path>
            <path fill="#ea4335" d="m153 219c22-69 116-109 179-50l55-54c-78-75-230-72-297 55"></path>
          </g>
        </svg>

        {mode === 'signup' ? 'Sign up with Google' : 'Login with Google'}
      </a>
    </div>
  );
}
