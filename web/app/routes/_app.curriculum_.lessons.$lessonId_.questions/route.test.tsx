import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom/vitest';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import QuestionsRoute from './route';

vi.mock('~/api/question', () => {
  return {
    questionApi: {
      getNext: vi.fn(),
      getList: vi.fn(),
      getGrade: vi.fn(),
      submitAnswer: vi.fn(),
      retakeLesson: vi.fn(),
    },
  };
});

describe('Questions route (MCQ flow)', () => {
  it('shows lesson complete screen and retake button calls API', async () => {
    const { questionApi } = (await import('~/api/question')) as unknown as {
      questionApi: {
        getNext: ReturnType<typeof vi.fn>;
        getGrade: ReturnType<typeof vi.fn>;
        retakeLesson: ReturnType<typeof vi.fn>;
        getList: ReturnType<typeof vi.fn>;
      };
    };

    // Simulate "no next question" -> throw object with status 404
    questionApi.getNext.mockRejectedValue({ status: 404 });
    questionApi.getGrade.mockResolvedValue({
      total_questions: 3,
      attempted: 3,
      correct: 2,
      percent: 67,
    });
    questionApi.retakeLesson.mockResolvedValue({ detail: 'ok' });
    questionApi.getList.mockResolvedValue([]); // progress computation not needed here

    const routes = [
      {
        path: '/:lessonId',
        element: <QuestionsRoute />,
      },
    ];
    const router = createMemoryRouter(routes, {
      initialEntries: ['/1'],
      initialIndex: 0,
    });

    // Create a fresh QueryClient per test to avoid cache/leakage between tests.
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } }, // speed up tests
    });

    render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    );

    // Grade UI should appear (find percent)
    expect(await screen.findByText(/67%/i)).toBeInTheDocument();

    // Click retake and assert API called
    const user = userEvent.setup();
    const button = screen.getByRole('button', { name: /retake/i });
    await user.click(button);

    expect(questionApi.retakeLesson).toHaveBeenCalled();

    // Clean up client state (optional)
    queryClient.clear();
  });
});
