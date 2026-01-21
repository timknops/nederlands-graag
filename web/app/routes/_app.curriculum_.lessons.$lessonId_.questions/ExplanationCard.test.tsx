import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ExplanationCard from './ExplanationCard';
import type { ApiLessonItem } from '~/types/question';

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

describe('ExplanationCard', () => {
  it('renders the title, text, and progress', () => {
    const item = buildExplanation();

    render(<ExplanationCard item={item} onNext={() => undefined} progressPercent={45} />);

    expect(screen.getByText('Explanation Title')).toBeInTheDocument();
    expect(screen.getByText('Explanation text')).toBeInTheDocument();
    expect(screen.getByLabelText('Progress 45%')).toBeInTheDocument();
  });

  it('falls back to a default title when missing', () => {
    const item = buildExplanation({ title: '   ' });

    render(<ExplanationCard item={item} onNext={() => undefined} />);

    expect(screen.getByText('Explanation')).toBeInTheDocument();
  });

  it('calls onNext when continue is clicked', async () => {
    const user = userEvent.setup();
    const onNext = vi.fn();

    render(<ExplanationCard item={buildExplanation()} onNext={onNext} />);

    await user.click(screen.getByRole('button', { name: 'Continue' }));

    expect(onNext).toHaveBeenCalledTimes(1);
  });
});
