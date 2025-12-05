import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';

type AuthContextType = {
  token: string | null;
  isAuthenticated: boolean;
  login: (token: string) => void;
  logout: () => void;
};

// We maken een context die deze waarden gaat bevatten
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Deze provider komt straks om je hele app heen te staan
export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => {
    // tijdens server-side render bestaat window/localStorage niet
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem('authToken');
  });

  // Elke keer als token verandert: opslaan / verwijderen in localStorage
  useEffect(() => {
    if (token) {
      localStorage.setItem('authToken', token);
    } else {
      localStorage.removeItem('authToken');
    }
  }, [token]);

  const login = (newToken: string) => {
    setToken(newToken);
  };

  const logout = () => {
    setToken(null);
  };

  const value: AuthContextType = {
    token,
    isAuthenticated: !!token,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Handige hook zodat je overal in de app auth kunt gebruiken
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth moet binnen AuthProvider gebruikt worden');
  }
  return ctx;
}
