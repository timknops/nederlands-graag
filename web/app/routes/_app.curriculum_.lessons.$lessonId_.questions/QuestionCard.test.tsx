import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

import QuestionCard from './QuestionCard';
import type { ApiQuestion } from '~/types/question';

const makeMcq = (): ApiQuestion => ({
  id: 1,
  text: 'Welke optie is goed?',
  kind: 'mcq',
  order: 1,
  is_active: true,
  options: [
    { id: 11, text: 'Wrong', order: 1 },
    { id: 12, text: 'Right', order: 2 },
    { id: 13, text: 'Distractor', order: 3 },
  ],
});

describe('QuestionCard (MCQ)', () => {
  it('renders progress and options and disables submit without selection', () => {
    const q = makeMcq();
    const onSelect = () => {};
    const onSubmit = () => {};
    const onNext = () => {};

    render(
      <QuestionCard
        lessonId="1"
        question={q}
        selectedOptionId={null}
        writtenAnswer=""
        onWritingChange={() => {}}
        submitted={false}
        isCorrect={null}
        correctOptionId={null}
        spellingFeedback={[]}
        referenceText={null}
        isSubmitting={false}
        progressPercent={25}
        onSelect={onSelect}
        onSubmit={onSubmit}
        onNext={onNext}
      />
    );

    expect(screen.getByRole('progressbar')).toHaveAttribute('value', '25');
    expect(screen.getByText('Welke optie is goed?')).toBeInTheDocument();

    // Submit button should be disabled because no selection
    expect(screen.getByRole('button', { name: /submit/i })).toBeDisabled();

    // Options exist
    expect(screen.getAllByRole('button').length).toBeGreaterThanOrEqual(4); // options + buttons
  });

  it('shows correct/incorrect feedback UI when submitted', async () => {
    const q = makeMcq();
    const onSelect = () => {};
    const onSubmit = () => {};
    const onNext = () => {};

    render(
      <QuestionCard
        lessonId="1"
        question={q}
        selectedOptionId={12}
        writtenAnswer=""
        onWritingChange={() => {}}
        submitted={true}
        isCorrect={true}
        correctOptionId={12}
        spellingFeedback={[]}
        referenceText={null}
        isSubmitting={false}
        progressPercent={50}
        onSelect={onSelect}
        onSubmit={onSubmit}
        onNext={onNext}
      />
    );

    // Correct feedback message present
    expect(screen.getByText(/Correct! Well done!/i)).toBeInTheDocument();

    // Next button present when submitted
    expect(screen.getByRole('button', { name: /next/i })).toBeInTheDocument();
  });
});
