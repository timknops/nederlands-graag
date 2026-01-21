import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import LessonQuestionsPage from './route';
import type { ApiLessonItem } from '~/types/question';

const useParamsMock = vi.fn();
const navigateMock = vi.fn();

vi.mock('react-router', async () => {
  const actual = await vi.importActual<typeof import('react-router')>('react-router');
  return {
    ...actual,
    useParams: () => useParamsMock(),
    useNavigate: () => navigateMock,
  };
});

const getNextItemMock = vi.fn();
const getItemsMock = vi.fn();

vi.mock('~/api/question', () => ({
  questionApi: {
    getNextItem: (...args: unknown[]) => getNextItemMock(...args),
    getItems: (...args: unknown[]) => getItemsMock(...args),
    getGrade: vi.fn(),
    submitAnswer: vi.fn(),
    retakeLesson: vi.fn(),
  },
}));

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

function renderRoute(queryClient: QueryClient) {
  return render(
    <QueryClientProvider client={queryClient}>
      <LessonQuestionsPage />
    </QueryClientProvider>
  );
}

const buildExplanation = (overrides: Partial<ApiLessonItem> = {}): ApiLessonItem => ({
  id: 1,
  title: 'Explanation Title',
  text: 'Explanation text',
  kind: 'exp',
  order: 1,
  is_active: true,
  options: [],
  ...overrides,
});

describe('LessonQuestionsPage explanations', () => {
  beforeEach(() => {
    useParamsMock.mockReturnValue({ lessonId: '10' });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders an explanation card and past explanations', async () => {
    const queryClient = createQueryClient();
    const previousExp = buildExplanation({ id: 1, title: 'Previous explanation', order: 1, text: 'Prev text' });
    const currentExp = buildExplanation({ id: 2, title: 'Current explanation', order: 2, text: 'Current text' });

    getNextItemMock.mockResolvedValue(currentExp);
    getItemsMock.mockResolvedValue([previousExp, currentExp]);

    renderRoute(queryClient);

    expect(await screen.findByText('Current explanation')).toBeInTheDocument();
    expect(screen.getByText('Current text')).toBeInTheDocument();
    expect(screen.getByText('Past explanations')).toBeInTheDocument();
    expect(screen.getByText('Previous explanation')).toBeInTheDocument();
    expect(screen.getByText('Prev text')).toBeInTheDocument();
  });

  it('shows empty state when there are no previous explanations', async () => {
    const queryClient = createQueryClient();
    const currentExp = buildExplanation({ id: 5, title: 'Solo explanation', order: 1, text: 'Solo text' });

    getNextItemMock.mockResolvedValue(currentExp);
    getItemsMock.mockResolvedValue([currentExp]);

    renderRoute(queryClient);

    expect(await screen.findByText('Solo explanation')).toBeInTheDocument();
    expect(screen.getByText('No earlier explanations yet.')).toBeInTheDocument();
  });
});
