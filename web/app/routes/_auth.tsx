import { Navigate, Outlet } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { getCurrentUser } from '~/api/user';

export default function AuthLayout() {
  const { data: me, isLoading } = useQuery({
    queryKey: ['currentUser'],
    queryFn: getCurrentUser,
    retry: false,
  });

  if (isLoading)
    return (
      <div className="flex min-h-screen items-center justify-center">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );

  if (me) return <Navigate to="/curriculum" replace />;

  return (
    <div className="bg-base-200 flex min-h-screen items-center justify-center p-4">
      <div className="card bg-base-100 w-full max-w-md shadow-xl">
        <div className="card-body">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
