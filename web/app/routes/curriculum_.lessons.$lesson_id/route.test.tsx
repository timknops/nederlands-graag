import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import LessonOverview, { loader } from './route';
import type { LessonDetail } from '~/types/curriculum';
import type { Route } from './+types/route';

vi.mock('~/api/curriculum', () => {
  return {
    curriculumApi: {
      getLessonDetail: vi.fn(),
    },
  };
});

const mockLesson: LessonDetail = {
  id: 1,
  title: 'In de klas',
  description: 'Les beschrijving',
  language_level: 'A1',
  progress: 20,
  completed: false,
  theme: { id: 2, title: 'School', description: 'School theme' },
  exercises: [
    { id: 10, title: 'Asking Questions', exercise_type: 'multiple_choice', progress: 10, completed: false },
    { id: 11, title: 'Listening Practice', exercise_type: 'listening', progress: 0, completed: false },
  ],
};

type LessonLoaderArgs = Route.LoaderArgs & {
  params: { lesson_id?: string };
};

describe('lesson loader', () => {
  it('calls API with lesson id and returns data', async () => {
    const { curriculumApi } = (await import('~/api/curriculum')) as unknown as {
      curriculumApi: { getLessonDetail: ReturnType<typeof vi.fn> };
    };

    curriculumApi.getLessonDetail.mockResolvedValue(mockLesson);

    const result = await loader({ params: { lesson_id: '1' } } as LessonLoaderArgs);

    expect(curriculumApi.getLessonDetail).toHaveBeenCalledWith(1);
    expect(result).toEqual(mockLesson);
  });

  it('throws on invalid lesson id', async () => {
    await expect(loader({ params: { lesson_id: 'abc' } } as LessonLoaderArgs)).rejects.toBeInstanceOf(Response);
  });
});

describe('LessonOverview', () => {
  it('renders lesson info and exercises', async () => {
    const routes = [
      {
        path: '/',
        element: <LessonOverview />,
        loader: () => mockLesson,
      },
    ];

    const router = createMemoryRouter(routes, { initialEntries: ['/'] });

    render(<RouterProvider router={router} />);

    expect(await screen.findByText(/Lesson "In de klas"/i)).toBeInTheDocument();
    expect(screen.getByText(/School/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Asking Questions' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Listening Practice' })).toBeInTheDocument();
  });
});
