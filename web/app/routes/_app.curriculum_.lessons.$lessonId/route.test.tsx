import React from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TestContext } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import fetchCookie from 'fetch-cookie';
import { CookieJar } from 'tough-cookie';
import LessonOverview from './route';
import { curriculumApi } from '~/api/curriculum';
import type { LessonDetail, Lessons, Themes } from '~/types/curriculum';

const useParamsMock = vi.fn();

const API_BASE = 'http://localhost:8000/api/v1';
const cookieJar = new CookieJar();
const fetchWithCookies = fetchCookie(fetch, cookieJar);

const apiFetchJson = async <T,>(path: string, options: RequestInit = {}): Promise<T> => {
  const res = await fetchWithCookies(`${API_BASE}${path}`, {
    ...options,
  });

  const data = (await res.json().catch(() => undefined)) as T | undefined;
  if (!res.ok) {
    throw { status: res.status, data };
  }

  return data as T;
};

const getCookieValue = async (name: string) => {
  const cookies = await cookieJar.getCookies(API_BASE);
  return cookies.find((cookie) => cookie.key === name)?.value;
};

const loginWithSeedUser = async () => {
  const csrfData = await apiFetchJson<{ csrfToken?: string } | undefined>('/auth/csrf', {
    method: 'GET',
    credentials: 'include',
  });

  const csrfToken = (await getCookieValue('csrftoken')) ?? csrfData?.csrfToken;

  if (!csrfToken) {
    throw new Error('Failed to fetch CSRF token.');
  }

  await apiFetchJson('/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRFToken': csrfToken,
    },
    body: JSON.stringify({ username: 'user0', password: 'password', role: 'learner' }),
    credentials: 'include',
  });

  const sessionId = await getCookieValue('sessionid');
  if (!sessionId) {
    throw new Error('Login failed or session cookie missing.');
  }
};

const authedFetchJson = async <T,>(path: string): Promise<T> => {
  return apiFetchJson<T>(path, {
    method: 'GET',
    credentials: 'include',
  });
};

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

describe('LessonOverview Real Data Related Suite', () => {
  let apiAvailable = false;
  let authReady = false;

  const skipIfApiUnavailable = (ctx: TestContext) => {
    if (!apiAvailable || !authReady) {
      ctx.skip();
    }
  };

  beforeAll(async () => {
    try {
      await apiFetchJson('/auth/csrf', { method: 'GET', credentials: 'include' });
      await loginWithSeedUser();
      apiAvailable = true;
      authReady = true;
    } catch {
      apiAvailable = false;
      authReady = false;
    }
  });

  // This set of tests will actually use the backend
  it('API is running (prerequisite test to conditionally run or auto fail the rest)', () => {
    expect(apiAvailable).toBe(true);
  });

  it('Throws on invalid lesson id upon invalid lesson id received', async (ctx: TestContext) => {
    skipIfApiUnavailable(ctx);
    await expect(authedFetchJson(`/curriculum/lessons/-1`)).rejects.toMatchObject({
      status: expect.any(Number),
    });
  });

  it('Calls API with lesson id and receives expected data structure', async (ctx: TestContext) => {
    skipIfApiUnavailable(ctx);
    const themes = await authedFetchJson<Themes>(`/curriculum?limit=1&offset=0`);
    if (!themes.items.length) ctx.skip();

    const themeId = String(themes.items[0].id);
    const themeWithLessons = await authedFetchJson<Lessons>(`/curriculum/themes/${themeId}/lessons`);
    if (!themeWithLessons.lessons.length) ctx.skip();

    const lessonId = themeWithLessons.lessons[0].id;
    const lessonDetail = await authedFetchJson<LessonDetail>(`/curriculum/lessons/${lessonId}`);

    expect(lessonDetail).toMatchObject({
      id: lessonId,
      title: expect.any(String),
      description: expect.any(String),
      language_level: expect.any(String),
      theme: {
        id: expect.any(Number),
        title: expect.any(String),
        description: expect.any(String),
      },
      progress: expect.any(Number),
      completed: expect.any(Boolean),
    });
  });

  it('Lesson overview API validates ID on the backend', async (ctx: TestContext) => {
    skipIfApiUnavailable(ctx);
    await expect(authedFetchJson(`/curriculum/lessons/0`)).rejects.toMatchObject({
      status: expect.any(Number),
    });
  });

  it('Lesson overview API returns 404 if lesson is not found', async (ctx: TestContext) => {
    skipIfApiUnavailable(ctx);
    await expect(authedFetchJson(`/curriculum/lessons/999999`)).rejects.toMatchObject({ status: 404 });
  });
});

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
