import { Outlet, NavLink, useLocation, useMatches, useNavigate } from 'react-router';
import { getCurrentUser, logoutUser } from '~/lib/api';
import { useEffect, useState } from 'react';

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

  // Get title from route handle, or default to current nav item label
  const routeTitle = matches
    .slice()
    .reverse()
    .find((match) => (match.handle as RouteHandle)?.title)?.handle as RouteHandle | undefined;

  const defaultTitle = navItems.find((item) => location.pathname.startsWith(item.href))?.label;
  const pageTitle = routeTitle?.title ?? defaultTitle ?? 'Nederlands Graag';

  type Me = { username: string; email?: string };

  const navigate = useNavigate();
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const user = await getCurrentUser();
        setMe(user);
      } catch {
        setMe(null);
      }
    })();
    // dependency array is empty to run only on mount
  }, []);

  async function handleLogout() {
    try {
      await logoutUser();
    } finally {
      setMe(null);
      navigate('/login');
    }
  }

  return (
    <div className="drawer lg:drawer-open">
      <input id="app-drawer" type="checkbox" className="drawer-toggle" />

      <div className="drawer-content">
        <nav className="navbar bg-base-300 w-full">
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
        </nav>

        <main className="p-4">
          <Outlet />
        </main>
      </div>

      <div className="drawer-side is-drawer-close:overflow-visible">
        <label htmlFor="app-drawer" aria-label="close sidebar" className="drawer-overlay"></label>
        <div className="bg-base-200 is-drawer-close:w-14 is-drawer-open:w-64 flex min-h-full flex-col items-start">
          <div className="border-base-300 flex h-16 w-full items-center gap-3 border-b px-3">
            <div className="bg-primary text-primary-content flex size-8 shrink-0 items-center justify-center rounded-lg font-bold">
              NG
            </div>
            <span className="is-drawer-close:hidden font-bold whitespace-nowrap">Nederlands Graag</span>
          </div>

          <ul className="menu w-full grow">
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

          {me ? (
            <>
              <div className="text-base-content/60 text-xs">Ingelogd als</div>
              <div className="truncate text-sm font-medium">{me.username}</div>
              <button type="button" onClick={handleLogout} className="btn btn-sm btn-outline w-full">
                Logout
              </button>
            </>
          ) : (
            <NavLink to="/login" className="btn btn-sm btn-primary w-full">
              Login
            </NavLink>
          )}
        </div>
      </div>
    </div>
  );
}
