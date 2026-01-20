import { useMemo } from 'react';
import type { ApiQuestion, SpellingIssue } from '~/types/question';
import OptionButton from './OptionButton';
import WritingAnswer from './WritingAnswer';

type QuestionCardProps = {
  lessonId: string;
  question: ApiQuestion;

  // MCQ
  selectedOptionId: number | null;

  // Writing
  writtenAnswer: string;
  onWritingChange: (value: string) => void;

  submitted: boolean;
  isCorrect: boolean | null;
  correctOptionId: number | null;
  spellingFeedback?: SpellingIssue[];
  referenceText?: string | null;

  isSubmitting: boolean;
  progressPercent?: number;

  onSelect: (id: number) => void;
  onSubmit: () => void;
  onNext: () => void;
};

/**
 * Returns a small object describing the question type UI text.
 * Kept local to avoid duplicating strings in markup.
 */
function questionTypeInformation(kind: ApiQuestion['kind']) {
  switch (kind) {
    case 'writing':
      return {
        title: 'Writing exercise',
        instruction: 'Translate the following sentence into Dutch',
      };
    case 'mcq':
      return {
        title: 'Multiple choice question',
        instruction: 'Choose the correct answer',
      };
    default:
      return null;
  }
}

/**
 * QuestionCard
 *
 * Renders a single question view. Handles:
 * - progress bar at top
 * - dynamic title/instruction by question type
 * - MCQ: list of OptionButton components (sorted by `order`)
 * - Writing: a `WritingAnswer` editor (separate component)
 * - Submit/Next button logic and feedback messages
 */
export default function QuestionCard({
  question,
  selectedOptionId,
  writtenAnswer,
  onWritingChange,
  submitted,
  isCorrect,
  correctOptionId,
  spellingFeedback,
  referenceText,
  isSubmitting,
  progressPercent = 0,
  onSelect,
  onSubmit,
  onNext,
}: QuestionCardProps) {
  // Sort options by `order` field for consistent display
  const sortedOptions = useMemo(
    () => [...question.options].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [question]
  );

  const information = questionTypeInformation(question.kind);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 text-center">
      {/* Progress bar*/}
      <progress
        className="progress progress-primary w-full"
        value={progressPercent}
        max={100}
        aria-label={`Progress ${progressPercent}%`}
      />

      {/* Dynamic Title */}
      {information && <h1 className="text-3xl font-semibold tracking-tight">{information.title}</h1>}

      {/* Dynamic Instruction */}
      {information && (
        <div className="bg-base-100 text-base-content mx-auto rounded-lg px-6 py-3 font-semibold shadow-sm">
          {information.instruction}
        </div>
      )}

      {/* Question Card */}
      <div className="card bg-base-100 text-left shadow-md">
        <div className="card-body space-y-6 p-8">
          {/* Question text */}
          <div className="text-center">
            <p className="text-lg font-medium">{question.text}</p>
          </div>

          {/* MCQ: render a grid of OptionButton components */}
          {question.kind === 'mcq' && (
            <div className="grid gap-3">
              {sortedOptions.map((opt, idx) => {
                const chosen = selectedOptionId === opt.id;

                // Determine feedback to pass to OptionButton
                const feedback = submitted
                  ? {
                      correct: correctOptionId != null ? opt.id === correctOptionId : Boolean(isCorrect && chosen),
                      chosen,
                    }
                  : undefined;

                return (
                  <OptionButton
                    key={opt.id}
                    index={idx}
                    option={opt}
                    selected={chosen}
                    disabled={isSubmitting}
                    feedback={feedback}
                    onSelect={() => onSelect(opt.id)}
                  />
                );
              })}
            </div>
          )}

          {/* Writing */}
          {question.kind === 'writing' && (
            <WritingAnswer
              value={writtenAnswer}
              disabled={submitted || isSubmitting}
              onChange={onWritingChange}
              submitted={submitted}
              isCorrect={isCorrect}
              spellingFeedback={spellingFeedback}
              referenceText={referenceText}
            />
          )}

          {/* Buttons: Submit shown before submitting, Next shown after submit */}
          <div className="flex items-center justify-end gap-3 pt-4">
            {!submitted && (
              <button
                className="btn btn-primary"
                disabled={
                  // Disable while submitting or if no answer selected
                  isSubmitting ||
                  (question.kind === 'mcq' && selectedOptionId == null) ||
                  (question.kind === 'writing' && writtenAnswer.trim() === '')
                }
                onClick={onSubmit}
              >
                {isSubmitting ? 'Submitting...' : 'Submit'}
              </button>
            )}

            {submitted && (
              <button className="btn" onClick={onNext} disabled={isSubmitting}>
                {isSubmitting ? 'Loading...' : 'Next'}
              </button>
            )}
          </div>

          {/* Feedback based on answer */}
          {submitted && isCorrect === true && (
            <div className="bg-success/10 text-success rounded-md px-4 py-3 text-center">
              <span className="font-medium">Correct! Well done!</span>
            </div>
          )}

          {submitted && isCorrect === false && (
            <div className="bg-error/10 text-error rounded-md px-4 py-3 text-center">
              <span className="font-medium">Incorrect, better luck next time!</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
