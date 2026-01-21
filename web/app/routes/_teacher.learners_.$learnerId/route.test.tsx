import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { MemoryRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import type { LessonProgress } from '~/types/teaching';

import TeacherLearnerDetail from './route';

/**
 * Renders the component with React Query + React Router providers.
 */
function renderWithProviders(ui: React.ReactElement, route = '/learners/1') {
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
          <Route path="/learners/:learnerId" element={ui} />
          <Route path="/learners/:learnerId/lessons/:lessonId" element={<div>Lesson Review</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const mockGetLearnerLessons = vi.fn();

vi.mock('~/api/teaching', () => ({
  teachingApi: {
    getLearnerLessons: (learnerId: number) => mockGetLearnerLessons(learnerId),
  },
}));

vi.mock('~/components/TeacherBreadcrumbs', () => ({
  TeacherBreadcrumbs: () => <div data-testid="breadcrumbs">Breadcrumbs</div>,
}));

describe('TeacherLearnerDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows loading spinner while fetching lessons', async () => {
    mockGetLearnerLessons.mockImplementation(() => new Promise(() => {}));

    renderWithProviders(<TeacherLearnerDetail />);

    expect(document.querySelector('.loading.loading-spinner')).toBeTruthy();
  });

  it('shows error state when fetch fails', async () => {
    mockGetLearnerLessons.mockRejectedValueOnce(new Error('Failed to load'));

    renderWithProviders(<TeacherLearnerDetail />);

    await waitFor(() => {
      expect(screen.getByText(/failed to load/i)).toBeInTheDocument();
    });
  });

  it('shows empty state when no completed lessons', async () => {
    mockGetLearnerLessons.mockResolvedValueOnce([]);

    renderWithProviders(<TeacherLearnerDetail />);

    await waitFor(() => {
      expect(screen.getByText(/no completed lessons/i)).toBeInTheDocument();
    });
  });

  it('renders completed lessons list correctly', async () => {
    const lessons: LessonProgress[] = [
      {
        lesson_id: 1,
        lesson_title: 'Greetings',
        theme_title: 'Basics',
        language_level: 'A1',
        progress: 100,
        completed: true,
        completed_at: '2025-01-20T10:00:00Z',
        has_feedback: false,
      },
      {
        lesson_id: 2,
        lesson_title: 'Numbers',
        theme_title: 'Basics',
        language_level: 'A1',
        progress: 100,
        completed: true,
        completed_at: '2025-01-19T14:00:00Z',
        has_feedback: true,
      },
    ];
    mockGetLearnerLessons.mockResolvedValueOnce(lessons);

    renderWithProviders(<TeacherLearnerDetail />);

    await waitFor(() => {
      expect(screen.getByText('Greetings')).toBeInTheDocument();
    });

    expect(screen.getByText('Numbers')).toBeInTheDocument();
    expect(screen.getAllByText('Basics')).toHaveLength(2);
    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.getByText('Given')).toBeInTheDocument();
  });

  it('navigates to lesson review on row click', async () => {
    const user = userEvent.setup();
    const lessons: LessonProgress[] = [
      {
        lesson_id: 42,
        lesson_title: 'Click Me',
        theme_title: 'Test',
        language_level: 'A1',
        progress: 100,
        completed: true,
        completed_at: '2025-01-20T10:00:00Z',
        has_feedback: false,
      },
    ];
    mockGetLearnerLessons.mockResolvedValueOnce(lessons);

    renderWithProviders(<TeacherLearnerDetail />);

    await waitFor(() => {
      expect(screen.getByText('Click Me')).toBeInTheDocument();
    });

    await user.click(screen.getByText('Click Me').closest('tr')!);

    await waitFor(() => {
      expect(screen.getByText('Lesson Review')).toBeInTheDocument();
    });
  });

  it('calls API with correct learner ID', async () => {
    mockGetLearnerLessons.mockResolvedValueOnce([]);

    renderWithProviders(<TeacherLearnerDetail />, '/learners/123');

    await waitFor(() => {
      expect(mockGetLearnerLessons).toHaveBeenCalledWith(123);
    });
  });
});
