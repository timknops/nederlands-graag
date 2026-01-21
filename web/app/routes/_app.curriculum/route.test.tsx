import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { MemoryRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import Curriculum from './route';
import { curriculumApi } from '~/api/curriculum';
import type { Themes } from '~/types/curriculum';

vi.mock('~/api/curriculum');
const mockCurriculumApi = vi.mocked(curriculumApi);

// Mock IntersectionObserver for infinite scroll
class MockIntersectionObserver {
  callback: IntersectionObserverCallback;

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
  }
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}

vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);

function renderWithProviders(route = '/curriculum') {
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
          <Route path="/curriculum" element={<Curriculum />} />
          <Route path="/curriculum/themes/:id/lessons" element={<div>Theme Lessons Page</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const mockThemesResponse: Themes = {
  items: [
    {
      id: 1,
      title: 'Dutch Basics',
      description: 'Learn the basics',
      lessons_count: 5,
      completed_lessons_count: 2,
    },
    {
      id: 2,
      title: 'Travel Dutch',
      description: 'Travel vocabulary',
      lessons_count: 3,
      completed_lessons_count: 3,
    },
    {
      id: 3,
      title: 'Advanced Grammar',
      description: 'Complex grammar rules',
      lessons_count: 8,
      completed_lessons_count: 0,
    },
  ],
  count: 3,
};

const mockEmptyResponse: Themes = {
  items: [],
  count: 0,
};

describe('Curriculum', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mock successful API response by default
    mockCurriculumApi.getThemes.mockResolvedValue(mockThemesResponse);
    mockCurriculumApi.searchThemes.mockResolvedValue(mockThemesResponse);
  });

  describe('loading state', () => {
    it('shows loading skeleton while fetching', async () => {
      let resolvePromise: (value: Themes) => void;
      mockCurriculumApi.getThemes.mockImplementation(() => new Promise((resolve) => (resolvePromise = resolve)));

      const { container } = renderWithProviders();

      // Should show skeleton loading elements
      expect(container.querySelector('.skeleton')).toBeInTheDocument();

      // Resolve to avoid React warnings
      await act(async () => {
        resolvePromise!(mockThemesResponse);
      });
    });
  });

  describe('error state', () => {
    it('shows error message when API fails', async () => {
      mockCurriculumApi.getThemes.mockRejectedValue(new Error('Failed to fetch'));

      renderWithProviders();

      await waitFor(() => {
        expect(screen.getByText(/something went wrong/i)).toBeInTheDocument();
      });
    });
  });

  describe('browse mode', () => {
    it('renders theme cards', async () => {
      renderWithProviders();

      await waitFor(() => {
        expect(screen.getByText('Dutch Basics')).toBeInTheDocument();
      });

      expect(screen.getByText('Travel Dutch')).toBeInTheDocument();
      expect(screen.getByText('Advanced Grammar')).toBeInTheDocument();
    });

    it('shows empty grid when no themes in browse mode', async () => {
      mockCurriculumApi.getThemes.mockResolvedValue(mockEmptyResponse);

      renderWithProviders();

      await waitFor(() => {
        // Browse mode shows an empty grid (no specific message)
        expect(mockCurriculumApi.getThemes).toHaveBeenCalled();
      });

      // No theme cards should be present
      expect(screen.queryByText('Dutch Basics')).not.toBeInTheDocument();
    });

    it('calls API with default parameters', async () => {
      renderWithProviders();

      await waitFor(() => {
        expect(mockCurriculumApi.getThemes).toHaveBeenCalledWith(
          expect.objectContaining({
            sort: 'most_progress',
            hideCompleted: false,
          })
        );
      });
    });
  });

  describe('filtering', () => {
    it('applies sort parameter from URL', async () => {
      renderWithProviders('/curriculum?sort=alphabetical');

      await waitFor(() => {
        expect(mockCurriculumApi.getThemes).toHaveBeenCalledWith(
          expect.objectContaining({
            sort: 'alphabetical',
          })
        );
      });
    });

    it('applies hide_completed parameter from URL', async () => {
      renderWithProviders('/curriculum?hide_completed=true');

      await waitFor(() => {
        expect(mockCurriculumApi.getThemes).toHaveBeenCalledWith(
          expect.objectContaining({
            hideCompleted: true,
          })
        );
      });
    });
  });

  describe('search mode', () => {
    it('switches to search mode when query param present', async () => {
      renderWithProviders('/curriculum?q=travel');

      await waitFor(() => {
        expect(mockCurriculumApi.searchThemes).toHaveBeenCalledWith(
          expect.objectContaining({
            query: 'travel',
          })
        );
      });

      expect(mockCurriculumApi.getThemes).not.toHaveBeenCalled();
    });

    it('shows search result count', async () => {
      mockCurriculumApi.searchThemes.mockResolvedValue({
        items: [mockThemesResponse.items[1]], // Just Travel Dutch
        count: 1,
      });

      renderWithProviders('/curriculum?q=travel');

      await waitFor(() => {
        expect(screen.getByText('Travel Dutch')).toBeInTheDocument();
      });

      // Should show result count (Found 1 theme)
      expect(screen.getByText(/found/i)).toBeInTheDocument();
      expect(screen.getByText('1')).toBeInTheDocument();
    });

    it('shows no results message for empty search', async () => {
      mockCurriculumApi.searchThemes.mockResolvedValue(mockEmptyResponse);

      renderWithProviders('/curriculum?q=nonexistent');

      await waitFor(() => {
        expect(screen.getByText(/no themes found/i)).toBeInTheDocument();
      });
    });
  });

  describe('theme card interactions', () => {
    it('navigates to theme lessons page on click', async () => {
      const user = userEvent.setup();
      renderWithProviders();

      await waitFor(() => {
        expect(screen.getByText('Dutch Basics')).toBeInTheDocument();
      });

      await user.click(screen.getByText('Dutch Basics'));

      await waitFor(() => {
        expect(screen.getByText('Theme Lessons Page')).toBeInTheDocument();
      });
    });
  });

  describe('theme progress display', () => {
    it('shows remaining lessons for in-progress themes', async () => {
      renderWithProviders();

      await waitFor(() => {
        // Dutch Basics: 5 - 2 = 3 left
        expect(screen.getByText('3 of 5 lessons left')).toBeInTheDocument();
      });
    });

    it('shows all lessons completed for finished themes', async () => {
      renderWithProviders();

      await waitFor(() => {
        // Travel Dutch: all 3 completed
        expect(screen.getByText('All lessons completed')).toBeInTheDocument();
      });
    });

    it('shows total lesson count for unstarted themes', async () => {
      renderWithProviders();

      await waitFor(() => {
        // Advanced Grammar: 0 completed, 8 total
        expect(screen.getByText('8 lessons')).toBeInTheDocument();
      });
    });
  });
});
