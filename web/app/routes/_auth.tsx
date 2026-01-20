import { Navigate, Outlet } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { currentUserQueryOptions, getOnboardingStatus } from '~/api/user';

export default function AuthLayout() {
  const { data: me, isLoading: meLoading } = useQuery(currentUserQueryOptions);

  const { data: onboarding, isLoading: onboardingLoading } = useQuery({
    queryKey: ['onboardingStatus'],
    queryFn: getOnboardingStatus,
    enabled: !!me && me.active_role === 'learner',
  });

  if (meLoading || (me?.active_role === 'learner' && onboardingLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  if (!me) {
    return (
      <div className="bg-base-300 flex min-h-screen items-center justify-center p-4">
        <div className="card bg-base-100 w-full max-w-md shadow-xl">
          <div className="card-body">
            <Outlet />
          </div>
        </div>
      </div>
    );
  }

  if (me.active_role === 'teacher') return <Navigate to="/teacher/dashboard" replace />;
  if (!onboarding?.completed) return <Navigate to="/onboarding" replace />;
  return <Navigate to="/curriculum" replace />;
}
