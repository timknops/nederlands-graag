import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom/vitest';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';

import OnboardingWizard from './route';
import { onboardingApi } from '~/api/onboarding';

/**
 * Tests for the Onboarding component.
 *
 * These tests verify the onboarding flow from the user's perspective:
 * - Initial welcome screen rendering
 * - Step navigation (forward and backward)
 * - Progress indicator visibility
 * - Final submission behavior
 * - Success and error handling when saving onboarding data
 *
 * Notes:
 * - Tests are written using React Testing Library and user-event
 * - Routing and API calls are mocked
 * - Individual step components are not tested here
 */

/* Mocking things */
// react-router: mock useNavigate to prevent real navigation
vi.mock('react-router', async () => {
  const actual = await vi.importActual<typeof import('react-router')>('react-router');
  return {
    ...actual,
    useNavigate: () => vi.fn(),
  };
});

// onboardingApi.update: mock network submission behavior
vi.mock('~/api/onboarding', () => ({
  onboardingApi: {
    update: vi.fn(),
  },
}));

/* Helpers so I don't have to rewrite */
// Create a fresh QueryClient for react-query context
function renderWizard() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  // Render the OnboardingWizard component wrapped in necessary providers:
  return render(
    <QueryClientProvider client={queryClient}>
      {' '}
      # wrap with react-query, so api works
      <MemoryRouter>
        {' '}
        # Wrap to simulate navigation
        <OnboardingWizard /> # Render the actual onboarding wizard
      </MemoryRouter>
    </QueryClientProvider>
  );
}

// Type representing a simulated user for testing
type User = ReturnType<typeof userEvent.setup>;

async function goToLastStep(user: User) {
  await user.click(screen.getByRole('button', { name: /start onboarding/i }));

  // Click Next until summary step
  while (screen.queryByRole('button', { name: /finish/i }) === null) {
    await user.click(screen.getByRole('button', { name: /next/i }));
  }
}

describe('OnboardingWizard testing step navigation, progress, and submission', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders welcome step first', () => {
    renderWizard();

    expect(screen.getByRole('button', { name: /start onboarding/i })).toBeInTheDocument();
  });

  it('moves to next step when "Start onboarding" is clicked', async () => {
    const user = userEvent.setup();
    renderWizard();

    await user.click(screen.getByRole('button', { name: /start onboarding/i }));

    // Wait for step to fully render
    expect(await screen.findByText(/what is your native language/i)).toBeInTheDocument();
  });

  it('shows progress indicator after first step', async () => {
    const user = userEvent.setup();
    renderWizard();

    await user.click(screen.getByRole('button', { name: /start onboarding/i }));

    expect(screen.getByText(/% completed/i)).toBeInTheDocument();
  });

  it('navigating forward and backward between steps', async () => {
    const user = userEvent.setup();
    renderWizard();

    await user.click(screen.getByRole('button', { name: /start onboarding/i }));

    // wait for native language step to render (animations present)
    expect(await screen.findByText(/what is your native language/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /next/i }));

    expect(await screen.findByText(/choose your interface language/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /back/i }));

    expect(await screen.findByText(/what is your native language/i)).toBeInTheDocument();
  });

  it('shows Finish button on last step', async () => {
    const user = userEvent.setup();
    renderWizard();

    await goToLastStep(user);

    expect(screen.getByRole('button', { name: /finish/i })).toBeInTheDocument();
  });

  it('calls onboardingApi.update when Finish is clicked', async () => {
    const user = userEvent.setup();
    vi.mocked(onboardingApi.update).mockResolvedValueOnce({
      id: 1,
      language_level: 'A0',
      learning_goals: [],
    });
    renderWizard();
    await goToLastStep(user);

    await user.click(screen.getByRole('button', { name: /finish/i }));

    expect(onboardingApi.update).toHaveBeenCalledTimes(1);
  });

  it('shows success message after successful submission', async () => {
    const user = userEvent.setup();
    vi.mocked(onboardingApi.update).mockResolvedValueOnce({
      id: 1,
      language_level: 'A0',
      learning_goals: [],
    });
    renderWizard();
    await goToLastStep(user);

    await user.click(screen.getByRole('button', { name: /finish/i }));

    expect(await screen.findByText(/onboarding saved/i)).toBeInTheDocument();
  });

  it('shows error message when submission fails', async () => {
    const user = userEvent.setup();
    vi.mocked(onboardingApi.update).mockRejectedValueOnce(new Error('Failed to save onboarding'));

    renderWizard();
    await goToLastStep(user);

    await user.click(screen.getByRole('button', { name: /finish/i }));

    expect(await screen.findByText(/failed to save onboarding/i)).toBeInTheDocument();
  });
});
