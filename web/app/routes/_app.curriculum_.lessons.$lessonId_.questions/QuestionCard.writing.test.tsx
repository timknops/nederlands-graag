import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom/vitest';

import QuestionCard from './QuestionCard';
import type { ApiQuestion } from '~/types/question';

// Focus on testing the writing question rendering and behavior here.
const writingQuestion: ApiQuestion = {
  id: 1,
  kind: 'writing',
  text: 'Translate this sentence',
  order: 1,
  is_active: true,
  options: [],
};

// Helper to render the QuestionCard with defaults, can override props
function renderQuestionCard(overrides = {}) {
  return render(
    <QuestionCard
      lessonId="lesson-1"
      question={writingQuestion}
      selectedOptionId={null}
      writtenAnswer=""
      onWritingChange={vi.fn()}
      submitted={false}
      isCorrect={null}
      correctOptionId={null}
      spellingFeedback={undefined}
      referenceText={undefined}
      isSubmitting={false}
      progressPercent={50}
      onSelect={vi.fn()}
      onSubmit={vi.fn()}
      onNext={vi.fn()}
      {...overrides}
    />
  );
}

describe('QuestionCard (writing)', () => {
  it('renders WritingAnswer when question kind is writing', () => {
    renderQuestionCard();

    // We only check that the writing UI exists
    expect(screen.getByPlaceholderText(/write your answer here/i)).toBeInTheDocument();
  });

  it('disables textarea when submitted is true', () => {
    renderQuestionCard({ submitted: true });

    const textarea = screen.getByRole('textbox');
    expect(textarea).toBeDisabled();
  });

  it('disables textarea when isSubmitting is true', () => {
    renderQuestionCard({ isSubmitting: true });

    const textarea = screen.getByRole('textbox');
    expect(textarea).toBeDisabled();
  });

  it('calls onWritingChange when typing in textarea', async () => {
    const user = userEvent.setup();
    const onWritingChange = vi.fn();

    renderQuestionCard({ onWritingChange });

    const textarea = screen.getByRole('textbox');
    await user.type(textarea, 'Hallo');

    // We only assert wiring, not number of calls
    expect(onWritingChange).toHaveBeenCalled();
  });

  it('disables submit button when written answer is empty', () => {
    renderQuestionCard({ writtenAnswer: '' });

    const submitButton = screen.getByRole('button', { name: /submit/i });
    expect(submitButton).toBeDisabled();
  });

  it('enables submit button when written answer is not empty', () => {
    renderQuestionCard({ writtenAnswer: 'Hallo' });

    const submitButton = screen.getByRole('button', { name: /submit/i });
    expect(submitButton).toBeEnabled();
  });

  it('calls onSubmit when submit button is clicked', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    renderQuestionCard({
      writtenAnswer: 'Hallo',
      onSubmit,
    });

    const submitButton = screen.getByRole('button', { name: /submit/i });
    await user.click(submitButton);

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});
