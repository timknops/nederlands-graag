import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import LessonOverview from './route';
import { curriculumApi } from '~/api/curriculum';

const useParamsMock = vi.fn();

vi.mock('react-router', async () => {
  const actual = await vi.importActual<typeof import('react-router')>('react-router');
  return {
    ...actual,
    useParams: () => useParamsMock(),
    Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) => (
      <a href={to} {...props}>
        {children}
      </a>
    ),
  };
});

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
    },
  });
}

function renderLessonOverview(queryClient: QueryClient) {
  return render(
    <QueryClientProvider client={queryClient}>
      <LessonOverview />
    </QueryClientProvider>
  );
}

describe('LessonOverview Mocked Data Related Suite', () => {
  // This set of tests will use Mocked Data when the page requests content from the API
  beforeEach(() => {
    useParamsMock.mockReturnValue({ lessonId: '1' });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    useParamsMock.mockReset();
  });

  it('Shows a Skeleton as the API is yet to return a response', () => {
    const queryClient = createQueryClient();
    const pending = new Promise(() => undefined);
    vi.spyOn(curriculumApi, 'getLessonDetail').mockReturnValue(pending as Promise<never>);

    renderLessonOverview(queryClient);

    expect(screen.getByText('Fetching Theme Title')).toBeInTheDocument();
  });

  it('Shows an error state if the API gives an error code as response', async () => {
    const queryClient = createQueryClient();
    vi.spyOn(curriculumApi, 'getLessonDetail').mockRejectedValue(new Error('API error: 404'));

    renderLessonOverview(queryClient);

    expect(
      await screen.findByText(
        'We could not find that lesson, perhaps it was moved? Please return to the curriculum using the button below, or fill in a different lesson ID'
      )
    ).toBeInTheDocument();
  });

  it('Renders the page with correct content when it receives (valid) data from the API', async () => {
    const queryClient = createQueryClient();
    vi.spyOn(curriculumApi, 'getLessonDetail').mockResolvedValue({
      id: 1,
      title: 'Lesson Title',
      description: 'Lesson Description',
      language_level: 'A1',
      theme: {
        id: 10,
        title: 'Theme Title',
        description: 'Theme Description',
      },
      progress: 0,
      completed: false,
    });

    renderLessonOverview(queryClient);

    expect(await screen.findByText('Theme Title')).toBeInTheDocument();
    expect(screen.getByText('Lesson Title')).toBeInTheDocument();
    expect(screen.getByText('Lesson Description')).toBeInTheDocument();
    expect(screen.getByText('Language level: A1')).toBeInTheDocument();
  });

  it('Renders "start" on the button when progress is not greater than 0', async () => {
    const queryClient = createQueryClient();
    vi.spyOn(curriculumApi, 'getLessonDetail').mockResolvedValue({
      id: 1,
      title: 'Lesson Title',
      description: 'Lesson Description',
      language_level: 'A2',
      theme: {
        id: 10,
        title: 'Theme Title',
        description: 'Theme Description',
      },
      progress: 0,
      completed: false,
    });

    renderLessonOverview(queryClient);

    expect(await screen.findByText('Start')).toBeInTheDocument();
  });

  it('Renders "continue" on the button when progress is greater than 0', async () => {
    const queryClient = createQueryClient();
    vi.spyOn(curriculumApi, 'getLessonDetail').mockResolvedValue({
      id: 1,
      title: 'Lesson Title',
      description: 'Lesson Description',
      language_level: 'B1',
      theme: {
        id: 10,
        title: 'Theme Title',
        description: 'Theme Description',
      },
      progress: 3,
      completed: false,
    });

    renderLessonOverview(queryClient);

    expect(await screen.findByText('Continue')).toBeInTheDocument();
  });
});
