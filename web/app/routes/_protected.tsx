import { Navigate, useLocation, Outlet } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { getCurrentUser, getOnboardingStatus } from '~/api/user';

export default function ProtectedLayout() {
  const { pathname } = useLocation();

  const { data: me, isLoading } = useQuery({
    queryKey: ['currentUser'],
    queryFn: getCurrentUser,
    retry: false,
  });

  const { data: status, isLoading: statusLoading } = useQuery({
    queryKey: ['onboardingStatus'],
    queryFn: getOnboardingStatus,
    retry: false,
    enabled: !!me,
  });

  if (isLoading || (me && statusLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  if (!me) return <Navigate to="/login" replace />;

  const isOnboardingRoute = pathname.startsWith('/onboarding');

  if (status?.completed && isOnboardingRoute) {
    return <Navigate to="/curriculum" replace />;
  }

  if (status && !status.completed && !isOnboardingRoute) {
    return <Navigate to="/onboarding" replace />;
  }

  return <Outlet />;
}
