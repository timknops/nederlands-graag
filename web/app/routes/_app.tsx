import { Navigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { currentUserQueryOptions, getOnboardingStatus } from '~/api/user';
import AppShell from '~/components/AppShell';

export default function AppLayout() {
  const { data: me, isLoading: meLoading } = useQuery(currentUserQueryOptions);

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

  if (!me) return <Navigate to="/login" replace />;

  // Teachers can't access learner pages
  if (me.active_role === 'teacher') {
    return <Navigate to="/teacher/dashboard" replace />;
  }

  if (status && !status.completed) {
    return <Navigate to="/onboarding" replace />;
  }

  return <AppShell />;
}
