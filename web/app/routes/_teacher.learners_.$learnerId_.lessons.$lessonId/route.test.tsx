import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { MemoryRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import type { LessonReview, FeedbackBatchResponse } from '~/types/teaching';

import TeacherLessonReview from './route';

function renderWithProviders(ui: React.ReactElement, route = '/learners/1/lessons/2') {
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
          <Route path="/learners/:learnerId/lessons/:lessonId" element={ui} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const mockGetLessonReview = vi.fn();
const mockSubmitFeedback = vi.fn();

vi.mock('~/api/teaching', () => ({
  teachingApi: {
    getLessonReview: (learnerId: number, lessonId: number) => mockGetLessonReview(learnerId, lessonId),
    submitFeedback: (learnerId: number, lessonId: number, payload: unknown) =>
      mockSubmitFeedback(learnerId, lessonId, payload),
  },
}));

vi.mock('~/components/TeacherBreadcrumbs', () => ({
  TeacherBreadcrumbs: () => <div data-testid="breadcrumbs">Breadcrumbs</div>,
}));

vi.mock('~/components/Toast', () => ({
  Toast: ({ message, show }: { message: string; show: boolean }) =>
    show ? <div data-testid="toast">{message}</div> : null,
}));

const mockLessonReview: LessonReview = {
  lesson_id: 2,
  lesson_title: 'Greetings',
  learner_id: 1,
  learner_username: 'testlearner',
  progress: 100,
  completed: true,
  attempts: [
    {
      attempt_id: 101,
      question_id: 1,
      question_text: 'What is hello in Dutch?',
      question_kind: 'mcq',
      answer_display: 'Hallo',
      correct_answer_display: 'Hallo',
      is_correct: true,
      answered_at: '2025-01-20T10:00:00Z',
      feedback: null,
    },
    {
      attempt_id: 102,
      question_id: 2,
      question_text: 'What is goodbye in Dutch?',
      question_kind: 'mcq',
      answer_display: 'Tot ziens',
      correct_answer_display: 'Dag',
      is_correct: false,
      answered_at: '2025-01-20T10:01:00Z',
      feedback: { feedback_text: 'Good try!', created_at: '2025-01-20T11:00:00Z', updated_at: '2025-01-20T11:00:00Z' },
    },
  ],
};

describe('TeacherLessonReview', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows loading spinner while fetching review', async () => {
    mockGetLessonReview.mockImplementation(() => new Promise(() => {}));

    renderWithProviders(<TeacherLessonReview />);

    expect(document.querySelector('.loading.loading-spinner')).toBeTruthy();
  });

  it('shows error state when fetch fails', async () => {
    mockGetLessonReview.mockRejectedValueOnce(new Error('Review not found'));

    renderWithProviders(<TeacherLessonReview />);

    await waitFor(() => {
      expect(screen.getByText(/review not found/i)).toBeInTheDocument();
    });
  });

  it('renders lesson review with attempts', async () => {
    mockGetLessonReview.mockResolvedValueOnce(mockLessonReview);

    renderWithProviders(<TeacherLessonReview />);

    await waitFor(() => {
      expect(screen.getByText('Greetings')).toBeInTheDocument();
    });

    expect(screen.getByText('@testlearner')).toBeInTheDocument();
    expect(screen.getByText('What is hello in Dutch?')).toBeInTheDocument();
    expect(screen.getByText('What is goodbye in Dutch?')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument(); // correct count
    expect(screen.getByText('50%')).toBeInTheDocument(); // percentage
  });

  it('shows existing feedback in textarea', async () => {
    mockGetLessonReview.mockResolvedValueOnce(mockLessonReview);

    renderWithProviders(<TeacherLessonReview />);

    await waitFor(() => {
      expect(screen.getByText('What is goodbye in Dutch?')).toBeInTheDocument();
    });

    const textareas = screen.getAllByPlaceholderText(/add feedback/i);
    expect(textareas[1]).toHaveValue('Good try!');
  });

  it('enables save button when feedback is changed', async () => {
    const user = userEvent.setup();
    mockGetLessonReview.mockResolvedValueOnce(mockLessonReview);

    renderWithProviders(<TeacherLessonReview />);

    await waitFor(() => {
      expect(screen.getByText('What is hello in Dutch?')).toBeInTheDocument();
    });

    const saveButton = screen.getByRole('button', { name: /save all feedback/i });
    expect(saveButton).toBeDisabled();

    const textareas = screen.getAllByPlaceholderText(/add feedback/i);
    await user.type(textareas[0], 'New feedback');

    expect(saveButton).not.toBeDisabled();
  });

  it('submits feedback when save button is clicked', async () => {
    const user = userEvent.setup();
    mockGetLessonReview.mockResolvedValueOnce(mockLessonReview);

    const feedbackResponse: FeedbackBatchResponse = {
      created_count: 1,
      updated_count: 0,
      feedback: [
        {
          attempt_id: 101,
          feedback_text: 'New feedback',
          created_at: '2025-01-20T12:00:00Z',
          updated_at: '2025-01-20T12:00:00Z',
        },
      ],
    };
    mockSubmitFeedback.mockResolvedValueOnce(feedbackResponse);

    renderWithProviders(<TeacherLessonReview />);

    await waitFor(() => {
      expect(screen.getByText('What is hello in Dutch?')).toBeInTheDocument();
    });

    const textareas = screen.getAllByPlaceholderText(/add feedback/i);
    await user.type(textareas[0], 'New feedback');

    await user.click(screen.getByRole('button', { name: /save all feedback/i }));

    await waitFor(() => {
      expect(mockSubmitFeedback).toHaveBeenCalledWith(1, 2, {
        feedback_items: expect.arrayContaining([
          expect.objectContaining({
            attempt_id: 101,
            feedback_text: 'New feedback',
          }),
        ]),
      });
    });
  });

  it('shows correct/incorrect badges for attempts', async () => {
    mockGetLessonReview.mockResolvedValueOnce(mockLessonReview);

    renderWithProviders(<TeacherLessonReview />);

    await waitFor(() => {
      expect(screen.getByText('What is hello in Dutch?')).toBeInTheDocument();
    });

    expect(screen.getByText('Correct')).toBeInTheDocument();
    expect(screen.getByText('Incorrect')).toBeInTheDocument();
  });

  it('calls API with correct learner and lesson IDs', async () => {
    mockGetLessonReview.mockResolvedValueOnce(mockLessonReview);

    renderWithProviders(<TeacherLessonReview />, '/learners/42/lessons/99');

    await waitFor(() => {
      expect(mockGetLessonReview).toHaveBeenCalledWith(42, 99);
    });
  });
});
