import { describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { MemoryRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import LessonCard from './LessonCard';
import type { LessonWithProgress } from '~/types/curriculum';

function renderWithProviders(ui: React.ReactElement, route = '/curriculum/themes/1/lessons') {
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
          <Route path="/curriculum/themes/:id/lessons" element={ui} />
          <Route path="/curriculum/lessons/:lessonId" element={<div>Lesson Detail Page</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const baseLesson: LessonWithProgress = {
  id: 1,
  title: 'Basic Greetings',
  description: 'Learn basic greetings in Dutch',
  language_level: 'A2',
  progress: 0,
  completed: false,
};

describe('LessonCard', () => {
  describe('basic rendering', () => {
    it('renders lesson title and description', () => {
      renderWithProviders(<LessonCard lesson={baseLesson} userLevel="A2" />);

      expect(screen.getByText('Basic Greetings')).toBeInTheDocument();
      expect(screen.getByText('Learn basic greetings in Dutch')).toBeInTheDocument();
    });

    it('shows language level badge', () => {
      renderWithProviders(<LessonCard lesson={baseLesson} userLevel="A2" />);

      expect(screen.getByText('A2')).toBeInTheDocument();
    });

    it('links to lesson detail page', async () => {
      const user = userEvent.setup();
      renderWithProviders(<LessonCard lesson={baseLesson} userLevel="A2" />);

      await user.click(screen.getByText('Basic Greetings'));

      await waitFor(() => {
        expect(screen.getByText('Lesson Detail Page')).toBeInTheDocument();
      });
    });
  });

  describe('progress display', () => {
    it('shows "Not started" for 0% progress', () => {
      const lesson = { ...baseLesson, progress: 0 };
      renderWithProviders(<LessonCard lesson={lesson} userLevel="A2" />);

      expect(screen.getByText('Not started')).toBeInTheDocument();
    });

    it('shows percentage for partial progress', () => {
      const lesson = { ...baseLesson, progress: 50 };
      renderWithProviders(<LessonCard lesson={lesson} userLevel="A2" />);

      expect(screen.getByText('50% complete')).toBeInTheDocument();
    });

    it('shows "Completed" for completed lessons', () => {
      const lesson = { ...baseLesson, progress: 100, completed: true };
      renderWithProviders(<LessonCard lesson={lesson} userLevel="A2" />);

      expect(screen.getByText('Completed')).toBeInTheDocument();
    });
  });

  describe('difficulty levels', () => {
    it('shows "Recommended" badge for current level', () => {
      const lesson: LessonWithProgress = { ...baseLesson, language_level: 'A2' };
      renderWithProviders(<LessonCard lesson={lesson} userLevel="A2" />);

      expect(screen.getByText('Recommended')).toBeInTheDocument();
    });

    it('shows "Below your level" for easier lessons', () => {
      const lesson: LessonWithProgress = { ...baseLesson, language_level: 'A1' };
      renderWithProviders(<LessonCard lesson={lesson} userLevel="A2" />);

      expect(screen.getByText('Below your level')).toBeInTheDocument();
    });

    it('shows "+1 level" for stretch lessons', () => {
      const lesson: LessonWithProgress = { ...baseLesson, language_level: 'B1' };
      renderWithProviders(<LessonCard lesson={lesson} userLevel="A2" />);

      expect(screen.getByText('+1 level')).toBeInTheDocument();
    });

    it('shows "+2 levels" for challenging lessons', () => {
      const lesson: LessonWithProgress = { ...baseLesson, language_level: 'B2' };
      renderWithProviders(<LessonCard lesson={lesson} userLevel="A2" />);

      expect(screen.getByText('+2 levels')).toBeInTheDocument();
    });

    it('shows "+3 levels" for advanced lessons', () => {
      const lesson: LessonWithProgress = { ...baseLesson, language_level: 'C1' };
      renderWithProviders(<LessonCard lesson={lesson} userLevel="A2" />);

      expect(screen.getByText('+3 levels')).toBeInTheDocument();
    });
  });

  describe('visual styling', () => {
    it('has ring highlight for current level lessons', () => {
      const lesson: LessonWithProgress = { ...baseLesson, language_level: 'A2' };
      const { container } = renderWithProviders(<LessonCard lesson={lesson} userLevel="A2" />);

      const card = container.querySelector('a');
      expect(card).toHaveClass('ring-2');
    });

    it('has checkmark overlay for completed lessons', () => {
      const lesson: LessonWithProgress = { ...baseLesson, completed: true, progress: 100 };
      const { container } = renderWithProviders(<LessonCard lesson={lesson} userLevel="A2" />);

      // Check for the success checkmark SVG
      const checkmark = container.querySelector('.text-success');
      expect(checkmark).toBeInTheDocument();
    });

    it('darkens image for completed lessons', () => {
      const lesson: LessonWithProgress = { ...baseLesson, completed: true, progress: 100 };
      const { container } = renderWithProviders(<LessonCard lesson={lesson} userLevel="A2" />);

      const img = container.querySelector('img');
      expect(img).toHaveClass('brightness-30');
    });
  });
});
