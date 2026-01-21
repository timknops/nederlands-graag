import { describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { MemoryRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import type { Theme } from '~/types/curriculum';
import ThemeCard from './ThemeCard';

function renderWithProviders(ui: React.ReactElement, route = '/curriculum') {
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
          <Route path="/curriculum" element={ui} />
          <Route path="/curriculum/themes/:id/lessons" element={<div>Theme Lessons Page</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const baseTheme: Theme = {
  id: 1,
  title: 'Dutch Basics',
  description: 'Learn the basics of Dutch',
  lessons_count: 5,
  completed_lessons_count: 0,
};

describe('ThemeCard', () => {
  it('renders theme title', () => {
    renderWithProviders(<ThemeCard theme={baseTheme} />);
    expect(screen.getByText('Dutch Basics')).toBeInTheDocument();
  });

  it('shows lesson count when no lessons completed', () => {
    renderWithProviders(<ThemeCard theme={baseTheme} />);
    expect(screen.getByText('5 lessons')).toBeInTheDocument();
  });

  it('shows remaining lessons when some completed', () => {
    const theme: Theme = { ...baseTheme, completed_lessons_count: 2 };
    renderWithProviders(<ThemeCard theme={theme} />);
    expect(screen.getByText('3 of 5 lessons left')).toBeInTheDocument();
  });

  it('shows completed message when all lessons done', () => {
    const theme: Theme = { ...baseTheme, completed_lessons_count: 5 };
    renderWithProviders(<ThemeCard theme={theme} />);
    expect(screen.getByText('All lessons completed')).toBeInTheDocument();
  });

  it('links to theme lessons page', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ThemeCard theme={baseTheme} />);

    await user.click(screen.getByText('Dutch Basics'));

    await waitFor(() => {
      expect(screen.getByText('Theme Lessons Page')).toBeInTheDocument();
    });
  });

  it('shows checkmark icon when all completed', () => {
    const theme: Theme = { ...baseTheme, completed_lessons_count: 5 };
    const { container } = renderWithProviders(<ThemeCard theme={theme} />);

    // The success checkmark should be visible
    const successIcon = container.querySelector('.bg-success');
    expect(successIcon).toBeInTheDocument();
  });
});
