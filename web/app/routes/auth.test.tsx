import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import LoginPage from './_auth.login';
import { MemoryRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

export function renderWithProviders(ui: React.ReactElement, route = '/login') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>
        <Routes>
          <Route path="/login" element={ui} />
          <Route path="/register" element={ui} />

          <Route path="/onboarding" element={<div>Onboarding page</div>} />
          <Route path="/teacher/dashboard" element={<div>Teacher dashboard</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

vi.mock('~/components/GoogleAuthButton', () => ({
  GoogleAuthButton: () => <div>GoogleAuthButton</div>,
}));

// API mocks
const loginUserMock = vi.fn();
const getCurrentUserMock = vi.fn();

vi.mock('../api/user', () => ({
  loginUser: (...args: unknown[]) => loginUserMock(...args),
  getCurrentUser: () => getCurrentUserMock(),
}));

function inputById(id: string) {
  const el = document.querySelector(id) as HTMLInputElement | null;
  if (!el) throw new Error(`Missing input ${id}`);
  return el;
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('login success (learner) -> navigates to /onboarding', async () => {
    loginUserMock.mockResolvedValueOnce({ detail: 'ok' });
    getCurrentUserMock.mockResolvedValueOnce({
      id: 1,
      username: 'john_doe',
      active_role: 'learner',
    });

    renderWithProviders(<LoginPage />, '/login');

    await userEvent.type(inputById('#login-username'), 'john_doe');
    await userEvent.type(inputById('#login-password'), 'StrongPass123!');

    await userEvent.click(screen.getByRole('button', { name: /^login$/i }));

    await waitFor(() => {
      expect(loginUserMock).toHaveBeenCalledWith('john_doe', 'StrongPass123!', 'learner');
    });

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

    await userEvent.click(screen.getByRole('button', { name: /teacher/i }));

    await userEvent.type(inputById('#login-username'), 'teacher1');
    await userEvent.type(inputById('#login-password'), 'StrongPass123!');

    await userEvent.click(screen.getByRole('button', { name: /^login$/i }));

    await waitFor(() => {
      expect(loginUserMock).toHaveBeenCalledWith('teacher1', 'StrongPass123!', 'teacher');
    });

    expect(await screen.findByText('Teacher dashboard')).toBeInTheDocument();
  });

  it('login failure -> shows error alert', async () => {
    loginUserMock.mockRejectedValueOnce(new Error('Invalid credentials'));

    renderWithProviders(<LoginPage />, '/login');

    await userEvent.type(inputById('#login-username'), 'john_doe');
    await userEvent.type(inputById('#login-password'), 'wrongpass');

    await userEvent.click(screen.getByRole('button', { name: /^login$/i }));

    expect(await screen.findByText(/invalid credentials/i)).toBeInTheDocument();
  });

  it('shows spinner while pending', async () => {
    loginUserMock.mockImplementationOnce(() => new Promise(() => {}));

    renderWithProviders(<LoginPage />, '/login');

    await userEvent.type(inputById('#login-username'), 'john_doe');
    await userEvent.type(inputById('#login-password'), 'StrongPass123!');

    await userEvent.click(screen.getByRole('button', { name: /^login$/i }));

    expect(document.querySelector('.loading.loading-spinner')).toBeTruthy();
  });
});
