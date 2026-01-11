import { Navigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { getCurrentUser, getOnboardingStatus } from '~/api/user';
import AppShell from '~/components/AppShell';

export default function AppLayout() {
  const { data: me, isLoading: meLoading } = useQuery({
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

  if (meLoading || (me && statusLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  if (status && !status.completed) {
    return <Navigate to="/onboarding" replace />;
  }

  if (!me) return <Navigate to="/login" replace />;

  return <AppShell />;
}
