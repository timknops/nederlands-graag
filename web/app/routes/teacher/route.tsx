import { Navigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { currentUserQueryOptions } from '~/api/user';
import AppShell, { type NavItem } from '~/components/AppShell';

const teacherNavItems: NavItem[] = [
  {
    label: 'Dashboard',
    href: '/teacher/dashboard',
    tooltip: 'Dashboard',
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        strokeLinejoin="round"
        strokeLinecap="round"
        strokeWidth="2"
        fill="none"
        stroke="currentColor"
        className="my-1.5 inline-block size-4"
      >
        <rect x="3" y="3" width="7" height="9" rx="1" />
        <rect x="14" y="3" width="7" height="5" rx="1" />
        <rect x="14" y="12" width="7" height="9" rx="1" />
        <rect x="3" y="16" width="7" height="5" rx="1" />
      </svg>
    ),
  },
  {
    label: 'Learners',
    href: '/teacher/learners',
    tooltip: 'My Learners',
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        strokeLinejoin="round"
        strokeLinecap="round"
        strokeWidth="2"
        fill="none"
        stroke="currentColor"
        className="my-1.5 inline-block size-4"
      >
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
];

export default function TeacherLayout() {
  const { data: me, isLoading } = useQuery(currentUserQueryOptions);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  if (!me) return <Navigate to="/login" replace />;
  if (me.active_role !== 'teacher') return <Navigate to="/curriculum" replace />;

  return <AppShell navItems={teacherNavItems} homeHref="/teacher/dashboard" />;
}
