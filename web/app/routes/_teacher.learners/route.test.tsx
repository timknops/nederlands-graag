import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { MemoryRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import type { LearnerSummary } from '~/types/teaching';

import TeacherLearners from './route';

/**
 * Renders the component with React Query + React Router providers.
 */
function renderWithProviders(ui: React.ReactElement, route = '/learners') {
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
          <Route path="/learners" element={ui} />
          <Route path="/learners/:learnerId" element={<div>Learner Detail</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const mockGetLearners = vi.fn();

vi.mock('~/api/teaching', () => ({
  teachingApi: {
    getLearners: () => mockGetLearners(),
  },
}));

describe('TeacherLearners', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows loading spinner while fetching learners', async () => {
    mockGetLearners.mockImplementation(() => new Promise(() => {})); // never resolves

    renderWithProviders(<TeacherLearners />);

    expect(document.querySelector('.loading.loading-spinner')).toBeTruthy();
  });

  it('shows error state when fetch fails', async () => {
    mockGetLearners.mockRejectedValueOnce(new Error('Network error'));

    renderWithProviders(<TeacherLearners />);

    await waitFor(() => {
      expect(screen.getByText(/network error/i)).toBeInTheDocument();
    });
  });

  it('shows empty state when no learners', async () => {
    mockGetLearners.mockResolvedValueOnce([]);

    renderWithProviders(<TeacherLearners />);

    await waitFor(() => {
      expect(screen.getByText(/no learners yet/i)).toBeInTheDocument();
    });
  });

  it('renders learner list correctly', async () => {
    const learners: LearnerSummary[] = [
      {
        id: 1,
        username: 'learner1',
        first_name: 'John',
        last_name: 'Doe',
        email: 'john@example.com',
        language_level: 'A1',
        permission_status: 'granted',
      },
      {
        id: 2,
        username: 'learner2',
        first_name: 'Jane',
        last_name: 'Smith',
        email: 'jane@example.com',
        language_level: 'B1',
        permission_status: 'granted',
      },
    ];
    mockGetLearners.mockResolvedValueOnce(learners);

    renderWithProviders(<TeacherLearners />);

    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    expect(screen.getByText('Jane Smith')).toBeInTheDocument();
    expect(screen.getByText('learner1')).toBeInTheDocument();
    expect(screen.getByText('learner2')).toBeInTheDocument();
    expect(screen.getByText('john@example.com')).toBeInTheDocument();
    expect(screen.getByText('A1')).toBeInTheDocument();
    expect(screen.getByText('B1')).toBeInTheDocument();
  });

  it('shows "No name provided" when learner has no name', async () => {
    const learners: LearnerSummary[] = [
      {
        id: 1,
        username: 'noname',
        first_name: '',
        last_name: '',
        email: 'noname@example.com',
        language_level: 'A2',
        permission_status: 'granted',
      },
    ];
    mockGetLearners.mockResolvedValueOnce(learners);

    renderWithProviders(<TeacherLearners />);

    await waitFor(() => {
      expect(screen.getByText(/no name provided/i)).toBeInTheDocument();
    });
  });

  it('navigates to learner detail on row click', async () => {
    const user = userEvent.setup();
    const learners: LearnerSummary[] = [
      {
        id: 42,
        username: 'clickme',
        first_name: 'Click',
        last_name: 'Me',
        email: 'click@example.com',
        language_level: 'A1',
        permission_status: 'granted',
      },
    ];
    mockGetLearners.mockResolvedValueOnce(learners);

    renderWithProviders(<TeacherLearners />);

    await waitFor(() => {
      expect(screen.getByText('Click Me')).toBeInTheDocument();
    });

    // Click the row
    await user.click(screen.getByText('Click Me').closest('tr')!);

    // Should navigate to learner detail
    await waitFor(() => {
      expect(screen.getByText('Learner Detail')).toBeInTheDocument();
    });
  });
});
