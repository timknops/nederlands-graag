import { Outlet, NavLink, useLocation, useMatches, useNavigate } from 'react-router';
import { getCurrentUser, logoutUser } from '~/api/user';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTitle } from '~/lib/TitleContext';

/**
 * Route handle interface for customizing AppShell behavior.
 *
 * To set a custom navbar title in a route:
 * ```ts
 * import type { RouteHandle } from '~/components/AppShell';
 *
 * export const handle: RouteHandle = {
 *   title: 'Custom Page Title',
 * };
 * ```
 */
export interface RouteHandle {
  title?: string;
}

const navItems = [
  {
    label: 'Curriculum',
    href: '/curriculum',
    tooltip: 'Curriculum',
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
        <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" />
      </svg>
    ),
  },
  {
    label: 'Settings',
    href: '/settings',
    tooltip: 'Settings',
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
        <path d="M20 7h-9" />
        <path d="M14 17H5" />
        <circle cx="17" cy="17" r="3" />
        <circle cx="7" cy="7" r="3" />
      </svg>
    ),
  },
];

export default function AppShell() {
  const location = useLocation();
  const matches = useMatches();
  const queryClient = useQueryClient();
  const dynamicTitle = useTitle();

  // Get title from route handle, or default to current nav item label
  const routeTitle = matches
    .slice()
    .reverse()
    .find((match) => (match.handle as RouteHandle)?.title)?.handle as RouteHandle | undefined;

  const defaultTitle = navItems.find((item) => location.pathname.startsWith(item.href))?.label;
  // Priority: dynamic title > route handle > nav item label > default
  const pageTitle = dynamicTitle ?? routeTitle?.title ?? defaultTitle ?? 'Nederlands Graag';

  const navigate = useNavigate();

  const { data: me, isLoading } = useQuery({
    queryKey: ['currentUser'],
    queryFn: getCurrentUser,
    retry: false,
  });

  const logoutMutation = useMutation({
    mutationFn: logoutUser,
    onSuccess: () => {
      queryClient.setQueryData(['currentUser'], null); // meteen "uitgelogd" in cache
      navigate('/login', { replace: true });
    },
  });

  function handleLogout() {
    logoutMutation.mutate();
  }
  return (
    <div className="drawer lg:drawer-open">
      <input id="app-drawer" type="checkbox" className="drawer-toggle" />

      <div className="drawer-content flex flex-col">
        <nav className="navbar bg-base-200 border-base-300 sticky top-0 z-50 border-b">
          <label htmlFor="app-drawer" aria-label="open sidebar" className="btn btn-square btn-ghost">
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
              <path d="M4 4m0 2a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z" />
              <path d="M9 4v16" />
              <path d="M14 10l2 2l-2 2" />
            </svg>
          </label>
          <div className="px-4 text-lg font-semibold">{pageTitle}</div>

          <div className="ml-auto flex items-center gap-3">
            {isLoading ? (
              <span className="loading loading-spinner loading-sm"></span>
            ) : me ? (
              <div className="dropdown dropdown-end">
                <button className="btn btn-ghost btn-sm">
                  <span className="font-medium"> Logged in as: {me.username}</span>
                </button>

                <ul className="menu dropdown-content bg-base-100 rounded-box mt-2 w-52 p-2 shadow">
                  <li>
                    <button onClick={() => navigate('/profile')}>Go to profile</button>
                  </li>
                  <li>
                    <button onClick={handleLogout} disabled={logoutMutation.isPending}>
                      {logoutMutation.isPending && <span className="loading loading-spinner loading-xs"></span>}
                      Logout
                    </button>
                  </li>
                </ul>
              </div>
            ) : null}
          </div>
        </nav>

        <main className="p-4 md:p-8">
          <Outlet />
        </main>
      </div>

      <div className="drawer-side is-drawer-close:overflow-visible">
        <label htmlFor="app-drawer" aria-label="close sidebar" className="drawer-overlay"></label>
        <div className="bg-base-200 border-base-300 is-drawer-close:w-14 is-drawer-open:w-52 flex min-h-full flex-col items-start gap-1 border-r">
          <NavLink
            to="/curriculum"
            className="border-base-300 hover:bg-base-300 flex h-16 w-full items-center gap-3 border-b px-3 transition-colors"
          >
            <div className="bg-primary text-primary-content flex size-8 shrink-0 items-center justify-center rounded-lg font-bold">
              NG
            </div>
            <span className="is-drawer-close:hidden font-bold whitespace-nowrap">Nederlands Graag</span>
          </NavLink>

          <ul className="menu w-full grow gap-1 pt-1">
            {navItems.map((item) => (
              <li key={item.href}>
                <NavLink
                  to={item.href}
                  className={({ isActive }) =>
                    `is-drawer-close:tooltip is-drawer-close:tooltip-right ${isActive ? 'bg-primary/10 text-primary' : ''}`
                  }
                  data-tip={item.tooltip}
                >
                  {item.icon}
                  <span className="is-drawer-close:hidden">{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
