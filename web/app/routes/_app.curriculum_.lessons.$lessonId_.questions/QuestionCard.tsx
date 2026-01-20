import { useMemo } from 'react';
import type { ApiQuestion } from '~/types/question';
import OptionButton from './OptionButton';

type QuestionCardProps = {
  lessonId: string;
  question: ApiQuestion;
  selectedOptionId: number | null;
  submitted: boolean;
  isCorrect: boolean | null;
  correctOptionId: number | null;
  isSubmitting: boolean;
  progressPercent?: number;
  onSelect: (id: number) => void;
  onSubmit: () => void;
  onNext: () => void;
};

export default function QuestionCard({
  question,
  selectedOptionId,
  submitted,
  isCorrect,
  correctOptionId,
  isSubmitting,
  progressPercent = 0,
  onSelect,
  onSubmit,
  onNext,
}: QuestionCardProps) {
  const sortedOptions = useMemo(
    () => [...question.options].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [question]
  );

  return (
    <div className="w-full max-w-3xl">
      <div className="card bg-base-200 shadow-md">
        <div className="card-body p-8">
          <section className="mt-4">
            <div className="mb-4">
              <progress
                className="progress progress-primary w-full"
                value={String(progressPercent)}
                max="100"
                aria-label={`Progress ${progressPercent}%`}
              />
            </div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <h3 className="text-xl font-semibold">Question</h3>
            </div>
            <div className="prose pb-4">
              <p className="text-lg font-medium">{question.text}</p>
            </div>

            <div className="grid gap-3">
              {sortedOptions.map((opt, idx) => {
                const chosen = selectedOptionId === opt.id;
                const feedback = submitted
                  ? {
                      correct: correctOptionId != null ? opt.id === correctOptionId : isCorrect === true && chosen,
                      chosen,
                    }
                  : undefined;

                return (
                  <OptionButton
                    key={String(opt.id)}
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

            <div className="mt-6 flex items-center gap-3">
              {!submitted && (
                <button
                  className={`btn btn-primary ${selectedOptionId == null ? 'btn-disabled' : ''}`}
                  disabled={selectedOptionId == null || isSubmitting}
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

              {submitted && isCorrect && (
                <div className="alert alert-success shadow-sm">
                  <div>
                    <span className="font-medium">Correct!</span>
                    <div className="text-sm">Good job — that is the correct answer.</div>
                  </div>
                </div>
              )}

              {submitted && isCorrect === false && (
                <div className="alert alert-error shadow-sm">
                  <div>
                    <span className="font-medium">Incorrect</span>
                    <div className="text-sm">Incorrect - better luck next time.</div>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
