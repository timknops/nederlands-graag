import React, { useMemo } from 'react';
import type { ApiQuestion } from '~/types/question';
import OptionButton from './OptionButton';

type Props = {
  lessonId: string;
  question: ApiQuestion;
  selectedOptionId: number | null;
  submitted: boolean;
  isCorrect: boolean | null;
  correctOptionId: number | null;
  isSubmitting: boolean;
  onSelect: (id: number) => void;
  onSubmit: () => void;
  onNext: () => void;
};

export default function QuestionCard({
  lessonId,
  question,
  selectedOptionId,
  submitted,
  isCorrect,
  correctOptionId,
  isSubmitting,
  onSelect,
  onSubmit,
  onNext,
}: Props) {
  const sortedOptions = useMemo(
    () => [...question.options].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [question]
  );

  return (
    <main className="bg-base-200 min-h-screen flex items-start justify-center p-8">
      <div className="w-full max-w-2xl">
        <div className="card bg-base-100 shadow-md">
          <div className="card-body">

            <section className="mt-4">
              <div className="prose pb-4">
                <p className="text-lg font-medium">{question.text}</p>
              </div>

              <div className="grid gap-3">
                {sortedOptions.map((opt, idx) => {
                  const chosen = selectedOptionId === opt.id;
                  const feedback =
                    submitted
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
                      <div className="text-sm">Good job — that's the correct answer.</div>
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
    </main>
  );
}