import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// Component under test
import LoginPage from './_auth.login';

// Routing & data providers used by the component
import { MemoryRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

/**
 * Helper function to render a component with all required providers:
 * - React Query (for API calls & caching)
 * - React Router (for navigation testing)
 *
 * This ensures the component behaves exactly like in the real application.
 */
export function renderWithProviders(ui: React.ReactElement, route = '/login') {
  const queryClient = new QueryClient({
    defaultOptions: {
      // Disable retries to keep tests deterministic
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>
        <Routes>
          {/* Routes that LoginPage can navigate to */}
          <Route path="/login" element={ui} />
          <Route path="/register" element={ui} />

          {/* Mock destination pages */}
          <Route path="/onboarding" element={<div>Onboarding page</div>} />
          <Route path="/teacher/dashboard" element={<div>Teacher dashboard</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

/**
 * Mock GoogleAuthButton component.
 * This prevents external Google auth logic from affecting tests.
 */
vi.mock('~/components/GoogleAuthButton', () => ({
  GoogleAuthButton: () => <div>GoogleAuthButton</div>,
}));

/**
 * Mock API functions used by LoginPage.
 * We control their behavior per test (success, failure, loading).
 */
const loginUserMock = vi.fn();
const getCurrentUserMock = vi.fn();

vi.mock('../api/user', () => ({
  loginUser: (...args: unknown[]) => loginUserMock(...args),
  getCurrentUser: () => getCurrentUserMock(),
}));

/**
 * Utility function to retrieve an input element by ID.
 * Throws an error if the element is not found, making tests fail fast.
 */
function inputById(id: string) {
  const el = document.querySelector(id) as HTMLInputElement | null;
  if (!el) throw new Error(`Missing input ${id}`);
  return el;
}

describe('LoginPage', () => {
  /**
   * Reset all mocks before each test to avoid shared state.
   */
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('login success (learner) -> navigates to /onboarding', async () => {
    // Mock successful login response
    loginUserMock.mockResolvedValueOnce({ detail: 'ok' });

    // Mock authenticated user with learner role
    getCurrentUserMock.mockResolvedValueOnce({
      id: 1,
      username: 'john_doe',
      active_role: 'learner',
    });

    renderWithProviders(<LoginPage />, '/login');

    // Fill in login form
    await userEvent.type(inputById('#login-username'), 'john_doe');
    await userEvent.type(inputById('#login-password'), 'StrongPass123!');

    // Submit login form
    await userEvent.click(screen.getByRole('button', { name: /^login$/i }));

    // Verify correct API call with learner role
    await waitFor(() => {
      expect(loginUserMock).toHaveBeenCalledWith('john_doe', 'StrongPass123!', 'learner');
    });

    // Expect navigation to onboarding page
    expect(await screen.findByText('Onboarding page')).toBeInTheDocument();
  });

  it('login success (teacher) -> navigates to /teacher/dashboard', async () => {
    loginUserMock.mockResolvedValueOnce({ detail: 'ok' });

    getCurrentUserMock.mockResolvedValueOnce({
      id: 2,
      username: 'teacher1',
      active_role: 'teacher',
    });

    renderWithProviders(<LoginPage />, '/login');

    // Select teacher role
    await userEvent.click(screen.getByRole('button', { name: /teacher/i }));

    // Fill in login form
    await userEvent.type(inputById('#login-username'), 'teacher1');
    await userEvent.type(inputById('#login-password'), 'StrongPass123!');

    // Submit login form
    await userEvent.click(screen.getByRole('button', { name: /^login$/i }));

    // Verify correct API call with teacher role
    await waitFor(() => {
      expect(loginUserMock).toHaveBeenCalledWith('teacher1', 'StrongPass123!', 'teacher');
    });

    // Expect navigation to teacher dashboard
    expect(await screen.findByText('Teacher dashboard')).toBeInTheDocument();
  });

  it('login failure -> shows error alert', async () => {
    // Mock failed login
    loginUserMock.mockRejectedValueOnce(new Error('Invalid credentials'));

    renderWithProviders(<LoginPage />, '/login');

    await userEvent.type(inputById('#login-username'), 'john_doe');
    await userEvent.type(inputById('#login-password'), 'wrongpass');

    await userEvent.click(screen.getByRole('button', { name: /^login$/i }));

    // Expect error message to be displayed
    expect(await screen.findByText(/invalid credentials/i)).toBeInTheDocument();
  });

  it('shows spinner while pending', async () => {
    // Mock a pending login request (never resolves)
    loginUserMock.mockImplementationOnce(() => new Promise(() => {}));

    renderWithProviders(<LoginPage />, '/login');

    await userEvent.type(inputById('#login-username'), 'john_doe');
    await userEvent.type(inputById('#login-password'), 'StrongPass123!');

    await userEvent.click(screen.getByRole('button', { name: /^login$/i }));

    // Expect loading spinner to be visible
    expect(document.querySelector('.loading.loading-spinner')).toBeTruthy();
  });
});
