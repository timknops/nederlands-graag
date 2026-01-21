import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import PastExplanationsCard from './PastExplanationsCard';
import type { ApiLessonItem } from '~/types/question';

const buildExplanation = (overrides: Partial<ApiLessonItem> = {}): ApiLessonItem => ({
  id: 1,
  title: 'Explanation One',
  text: 'Explanation text',
  kind: 'exp',
  order: 1,
  is_active: true,
  options: [],
  ...overrides,
});

describe('PastExplanationsCard', () => {
  it('shows a placeholder when there are no explanations', () => {
    render(<PastExplanationsCard explanations={[]} />);

    expect(screen.getByText('No earlier explanations yet.')).toBeInTheDocument();
  });

  it('renders past explanations with titles and text', () => {
    const explanations = [
      buildExplanation({ id: 1, title: 'First explanation', text: 'First text', order: 1 }),
      buildExplanation({ id: 2, title: ' ', text: 'Second text', order: 2 }),
    ];

    render(<PastExplanationsCard explanations={explanations} />);

    expect(screen.getByText('Past explanations')).toBeInTheDocument();

    expect(screen.getByText('First explanation')).toBeInTheDocument();
    expect(screen.getByText('Explanation 2')).toBeInTheDocument();

    expect(screen.getByText('First text')).toBeInTheDocument();
    expect(screen.getByText('Second text')).toBeInTheDocument();
  });
});
