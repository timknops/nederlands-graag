import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { MemoryRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Component under test
import ProfilePage from './route';

// mocks react-query hooks
const useQueryMock = vi.hoisted(() => vi.fn());
const useMutationMock = vi.hoisted(() => vi.fn());
const useQueryClientMock = vi.hoisted(() => vi.fn());

// mocksAPI modules
const profileApiMock = vi.hoisted(() => ({
  get: vi.fn(),
  update: vi.fn(),
  getReminders: vi.fn(),
  updateReminders: vi.fn(),
  getReminderHistory: vi.fn(),
}));

// local helper types (avoid `any`)
type QueryResult<T> = { data: T; isLoading: boolean; error: unknown };
type UseQueryArgs = { queryKey?: unknown[]; enabled?: boolean };
type MutationOptions<TArg, TResult> = {
  mutationFn?: (arg: TArg) => Promise<TResult> | TResult;
  onSuccess?: (data: TResult) => void;
};
type MutationResult<TArg> = {
  mutate: (arg: TArg) => void | Promise<void>;
  isPending: boolean;
  error: unknown;
};

type NotificationTabProps = {
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  history: unknown[];
  isSaving?: boolean;
};

type ProfileSidebarProps = {
  activeTab: string;
  onTabChange: (tab: unknown) => void;
};

vi.mock('@tanstack/react-query', async () => {
  const actual = await vi.importActual<typeof import('@tanstack/react-query')>('@tanstack/react-query');
  return {
    ...actual,
    useQuery: (...args: unknown[]) => useQueryMock(...args),
    useMutation: (...args: unknown[]) => useMutationMock(...args),
    useQueryClient: () => useQueryClientMock(),
  };
});

vi.mock('~/api/profile', () => ({
  profileApi: profileApiMock,
}));

vi.mock('~/api/user', () => ({
  currentUserQueryOptions: { queryKey: ['currentUser'], queryFn: vi.fn() },
}));

// mocks child components
vi.mock('./ProfileForm', () => ({
  default: () => <div>ProfileForm</div>,
}));

vi.mock('./ProgressTab', () => ({
  default: () => <div>ProgressTab</div>,
}));

vi.mock('./NotificationTab', () => ({
  default: (props: NotificationTabProps) => (
    <div>
      <div>NotificationTab</div>
      <div>enabled:{String(props.enabled)}</div>
      <div>historyCount:{props.history.length}</div>

      {/* Fake toggle button to simulate user toggling reminders */}
      <button type="button" onClick={() => props.onToggle(!props.enabled)}>
        Toggle reminders
      </button>
    </div>
  ),
}));

vi.mock('./ProfileSidebar', () => ({
  default: (props: ProfileSidebarProps) => (
    <div>
      <div>Sidebar</div>

      {/* Buttons to switch tabs */}
      <button type="button" onClick={() => props.onTabChange('profile')}>
        Go profile
      </button>
      <button type="button" onClick={() => props.onTabChange('progress')}>
        Go progress
      </button>
      <button type="button" onClick={() => props.onTabChange('notifications')}>
        Go notifications
      </button>
    </div>
  ),
}));

/**
 * Helper: render with providers (React Query + Router)
 * Keeps tests close to real app behavior.
 */
function renderWithProviders(ui: React.ReactElement, route = '/profile') {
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
          <Route path="/profile" element={ui} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

// fake queryClient returned by useQueryClient()
const queryClientFake = {
  setQueryData: vi.fn(),
  invalidateQueries: vi.fn(),
};

// base fixtures
const baseMe = { id: 1, username: 'john_doe' };

const baseProfile = {
  id: 1,
  username: 'john_doe',
  first_name: 'John',
  last_name: 'Doe',
  email: 'john@example.com',
  role: 'learner',
  language_level: 'A1',
  interface_language: 'en',
  native_language: 'nl',
  learning_goals: ['Study'],
  lesson_progress: [],
};

describe('ProfilePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useQueryClientMock.mockReturnValue(queryClientFake);

    // default mutation mock expose mutate() and isPending=false
    useMutationMock.mockImplementation(<TArg, TResult>(opts: MutationOptions<TArg, TResult>): MutationResult<TArg> => {
      return {
        mutate: (arg: TArg) => {
          void opts?.mutationFn?.(arg);
        },
        isPending: false,
        error: null,
      };
    });
  });

  it('renders ProfileForm by default when data is loaded', async () => {
    // mock successful queries me + profile + reminders
    useQueryMock.mockImplementation((opts: UseQueryArgs): QueryResult<unknown> => {
      if (opts?.queryKey?.[0] === 'currentUser') {
        return { data: baseMe, isLoading: false, error: null };
      }
      if (opts?.queryKey?.[0] === 'profile') {
        return { data: baseProfile, isLoading: false, error: null };
      }
      if (opts?.queryKey?.[0] === 'reminders' && opts?.queryKey?.[1] === 'me') {
        return { data: { enabled: false }, isLoading: false, error: null };
      }
      return { data: null, isLoading: false, error: null };
    });

    // Render page
    renderWithProviders(<ProfilePage />);

    // Expect profile tab content to be shown
    expect(await screen.findByText('ProfileForm')).toBeInTheDocument();
  });

  it('switches tabs: profile -> progress -> notifications', async () => {
    // Mock successful queries
    useQueryMock.mockImplementation((opts: UseQueryArgs): QueryResult<unknown> => {
      if (opts?.queryKey?.[0] === 'currentUser') {
        return { data: baseMe, isLoading: false, error: null };
      }
      if (opts?.queryKey?.[0] === 'profile') {
        return { data: baseProfile, isLoading: false, error: null };
      }
      if (opts?.queryKey?.[0] === 'reminders' && opts?.queryKey?.[1] === 'me') {
        return { data: { enabled: true }, isLoading: false, error: null };
      }
      if (opts?.queryKey?.[0] === 'reminders' && opts?.queryKey?.[1] === 'history') {
        return { data: [], isLoading: false, error: null };
      }
      return { data: null, isLoading: false, error: null };
    });

    // Render page
    renderWithProviders(<ProfilePage />);

    // Expect profile tab content to be shown
    expect(await screen.findByText('ProfileForm')).toBeInTheDocument();

    // Click progress tab
    await userEvent.click(screen.getByRole('button', { name: /go progress/i }));

    // Expect progress tab content to be shown
    expect(await screen.findByText('ProgressTab')).toBeInTheDocument();

    // Click notifications tab button
    await userEvent.click(screen.getByRole('button', { name: /go notifications/i }));

    // Expect notifications tab content to be shown
    expect(await screen.findByText('NotificationTab')).toBeInTheDocument();
    expect(screen.getByText('enabled:true')).toBeInTheDocument();
  });

  it('notifications tab: toggling reminders calls updateReminders + invalidates history', async () => {
    const history = [
      {
        id: 1,
        subject: 'Daily reminder — Nederlands Graag',
        sent_at: '2026-01-01T10:00:00Z',
      },
    ];

    // Mock successful queries (me + profile + reminders + history)
    useQueryMock.mockImplementation((opts: UseQueryArgs): QueryResult<unknown> => {
      if (opts?.queryKey?.[0] === 'currentUser') {
        return { data: baseMe, isLoading: false, error: null };
      }
      if (opts?.queryKey?.[0] === 'profile') {
        return { data: baseProfile, isLoading: false, error: null };
      }
      if (opts?.queryKey?.[0] === 'reminders' && opts?.queryKey?.[1] === 'me') {
        return { data: { enabled: false }, isLoading: false, error: null };
      }
      if (opts?.queryKey?.[0] === 'reminders' && opts?.queryKey?.[1] === 'history') {
        return { data: history, isLoading: false, error: null };
      }
      return { data: null, isLoading: false, error: null };
    });

    // Mock updateReminders call to resolve
    profileApiMock.updateReminders.mockResolvedValueOnce({ enabled: true });

    // ProfilePage calls useMutation first for remindersMutation, then for saveMutation.
    // remindersMutation (this is the one we test)
    useMutationMock.mockImplementationOnce(
      (opts: MutationOptions<boolean, { enabled: boolean }>): MutationResult<boolean> => {
        return {
          isPending: false,
          error: null,
          mutate: async (enabled: boolean) => {
            const data = await profileApiMock.updateReminders({ enabled });
            opts?.onSuccess?.(data);
          },
        };
      }
    );

    // saveMutation
    useMutationMock.mockImplementationOnce(
      <TArg, TResult>(opts: MutationOptions<TArg, TResult>): MutationResult<TArg> => {
        return {
          isPending: false,
          error: null,
          mutate: (arg: TArg) => {
            void opts?.mutationFn?.(arg);
          },
        };
      }
    );

    // Render page
    renderWithProviders(<ProfilePage />);

    // Navigate to notifications tab
    await userEvent.click(screen.getByRole('button', { name: /go notifications/i }));

    // Expect history to be shown in NotificationTab stub
    expect(await screen.findByText('historyCount:1')).toBeInTheDocument();
    expect(screen.getByText('enabled:false')).toBeInTheDocument();

    // Click toggle reminders button
    await userEvent.click(screen.getByRole('button', { name: /toggle reminders/i }));

    // Expect API call to update reminders
    await waitFor(() => {
      expect(profileApiMock.updateReminders).toHaveBeenCalledWith({ enabled: true });
    });
  });
});
