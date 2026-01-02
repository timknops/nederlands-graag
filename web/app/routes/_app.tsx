import { Navigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { getCurrentUser } from '~/api/user';
import AppShell from '~/components/AppShell';

export default function AppLayout() {
  const { data: me, isLoading } = useQuery({
    queryKey: ['currentUser'],
    queryFn: getCurrentUser,
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  if (!me) {
    return <Navigate to="/login" replace />;
  }

  return <AppShell />;
}
