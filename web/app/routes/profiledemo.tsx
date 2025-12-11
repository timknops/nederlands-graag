import { useEffect, useState, type ReactElement } from 'react';
import { useNavigate } from 'react-router';
import { getCurrentUser, logoutUser } from '../lib/api';
import { useAuth } from '../auth';

type CurrentUser = {
  email?: string;
  username?: string;
  [key: string]: unknown;
};

export default function ProfilePage(): ReactElement {
  const navigate = useNavigate();
  const { token, logout } = useAuth() as {
    token: string | null;
    logout: () => void;
  };

  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  // Als je niet ingelogd bent → direct naar /login
  useEffect(() => {
    if (!token) {
      navigate('/login', { replace: true });
    }
  }, [token, navigate]);

  useEffect(() => {
    if (!token) return;

    let cancelled = false;

    async function loadUser() {
      try {
        const data = await getCurrentUser(token as string);
        if (!cancelled) {
          setUser(data);
        }
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          setError('Unable to load user data');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadUser();

    return () => {
      cancelled = true;
    };
  }, [token]);

  async function handleLogout() {
    if (!token) {
      logout();
      navigate('/login', { replace: true });
      return;
    }

    setLoggingOut(true);
    try {
      // backend-token ongeldig maken
      await logoutUser(token);
    } catch (err) {
      console.error('Logout failed on the server, proceeding to log out anyway:', err);
      // we log out on the frontend side anyway
    } finally {
      logout(); // remove token from context / storage
      setLoggingOut(false);
      navigate('/login', { replace: true });
    }
  }

  if (!token) {
    // very briefly visible during redirect
    return <div className="flex min-h-screen items-center justify-center">Redirecting to login…</div>;
  }

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center">Loading user…</div>;
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="alert alert-error max-w-md">
          <span>{error}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-base-200 flex min-h-screen items-center justify-center">
      <div className="bg-base-100 mx-4 w-full max-w-md space-y-4 p-8 shadow-lg">
        <h1 className="text-base-content mb-4 text-2xl font-semibold">Profiel demo</h1>

        <p className="text-sm">
          Je bent nu <span className="font-semibold">ingelogd</span> als:
        </p>

        <div className="border-base-300 bg-base-200 rounded border p-3 text-sm">
          <div className="font-mono break-all">{user?.email ?? 'Geen e-mail ontvangen van de API'}</div>
        </div>

        <div className="border-base-300 bg-base-200 rounded border p-3 text-sm">
          <div className="font-mono break-all">{user?.username ?? 'Geen gebruikersnaam ontvangen van de API'}</div>
        </div>

        <div className="form-control mt-4">
          <button
            type="button"
            className={`btn btn-sm btn-error w-full ${loggingOut ? 'loading' : ''}`}
            onClick={handleLogout}
            disabled={loggingOut}
          >
            Uitloggen
          </button>
        </div>
      </div>
    </div>
  );
}
