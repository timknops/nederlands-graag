import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { AttemptReview } from '~/types/teaching';
import { QuestionCard } from './QuestionCard';

const baseAttempt: AttemptReview = {
  attempt_id: 1,
  question_id: 1,
  question_text: 'What is hello in Dutch?',
  question_kind: 'mcq',
  answer_display: 'Hallo',
  correct_answer_display: 'Hallo',
  is_correct: true,
  answered_at: '2025-01-20T10:00:00Z',
  feedback: null,
};

describe('QuestionCard', () => {
  it('renders question text and index', () => {
    render(<QuestionCard attempt={baseAttempt} index={3} feedbackValue="" onFeedbackChange={vi.fn()} />);

    expect(screen.getByText('What is hello in Dutch?')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('shows correct badge for correct answer', () => {
    render(<QuestionCard attempt={baseAttempt} index={1} feedbackValue="" onFeedbackChange={vi.fn()} />);

    expect(screen.getByText('Correct')).toBeInTheDocument();
  });

  it('shows incorrect badge for incorrect answer', () => {
    const incorrectAttempt: AttemptReview = {
      ...baseAttempt,
      is_correct: false,
      answer_display: 'Dag',
    };

    render(<QuestionCard attempt={incorrectAttempt} index={1} feedbackValue="" onFeedbackChange={vi.fn()} />);

    expect(screen.getByText('Incorrect')).toBeInTheDocument();
  });

  it('displays learner answer', () => {
    render(<QuestionCard attempt={baseAttempt} index={1} feedbackValue="" onFeedbackChange={vi.fn()} />);

    expect(screen.getByText('Hallo')).toBeInTheDocument();
  });

  it('shows correct answer when incorrect', () => {
    const incorrectAttempt: AttemptReview = {
      ...baseAttempt,
      is_correct: false,
      answer_display: 'Dag',
      correct_answer_display: 'Hallo',
    };

    render(<QuestionCard attempt={incorrectAttempt} index={1} feedbackValue="" onFeedbackChange={vi.fn()} />);

    expect(screen.getByText('Dag')).toBeInTheDocument();
    expect(screen.getByText('Hallo')).toBeInTheDocument();
  });

  it('shows question type badge for MCQ', () => {
    render(<QuestionCard attempt={baseAttempt} index={1} feedbackValue="" onFeedbackChange={vi.fn()} />);

    expect(screen.getByText('Multiple Choice')).toBeInTheDocument();
  });

  it('shows question type badge for writing', () => {
    const writingAttempt: AttemptReview = {
      ...baseAttempt,
      question_kind: 'writing',
    };

    render(<QuestionCard attempt={writingAttempt} index={1} feedbackValue="" onFeedbackChange={vi.fn()} />);

    expect(screen.getByText('Writing')).toBeInTheDocument();
  });

  it('shows "Has feedback" badge when feedback exists', () => {
    const attemptWithFeedback: AttemptReview = {
      ...baseAttempt,
      feedback: {
        feedback_text: 'Great job!',
        created_at: '2025-01-20T11:00:00Z',
        updated_at: '2025-01-20T11:00:00Z',
      },
    };

    render(
      <QuestionCard attempt={attemptWithFeedback} index={1} feedbackValue="Great job!" onFeedbackChange={vi.fn()} />
    );

    expect(screen.getByText('Has feedback')).toBeInTheDocument();
  });

  it('displays feedback value in textarea', () => {
    render(<QuestionCard attempt={baseAttempt} index={1} feedbackValue="Some feedback" onFeedbackChange={vi.fn()} />);

    expect(screen.getByDisplayValue('Some feedback')).toBeInTheDocument();
  });

  it('calls onFeedbackChange when typing', async () => {
    const user = userEvent.setup();
    const onFeedbackChange = vi.fn();

    render(<QuestionCard attempt={baseAttempt} index={1} feedbackValue="" onFeedbackChange={onFeedbackChange} />);

    const textarea = screen.getByPlaceholderText(/add feedback/i);
    await user.type(textarea, 'N');

    expect(onFeedbackChange).toHaveBeenCalledWith('N');
  });
});
