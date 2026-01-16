import { useMemo } from 'react';
import type { ApiQuestion, SpellingIssue } from '~/types/question';
import OptionButton from './OptionButton';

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
  onSelect: (id: number) => void;
  onSubmit: () => void;
  onNext: () => void;
};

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
            {/* Question text */}
            <div className="prose pb-4">
              <p className="text-lg font-medium">{question.text}</p>
            </div>

            {/* MCQ */}
            {question.kind === 'mcq' && (
              <div className="grid gap-3">
                {sortedOptions.map((opt, idx) => {
                  const chosen = selectedOptionId === opt.id;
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

            {/* WRITING */}
            {question.kind === 'writing' && (
              <div className="space-y-4">
                {referenceText && (
                  <div className="alert alert-info">
                    <span className="font-medium">Example:</span>
                    <span className="ml-2">{referenceText}</span>
                  </div>
                )}

                <textarea
                  className="textarea textarea-bordered min-h-[120px] w-full"
                  value={writtenAnswer}
                  disabled={submitted || isSubmitting}
                  onChange={(e) => onWritingChange(e.target.value)}
                  placeholder="Write your answer here..."
                />

                {spellingFeedback && spellingFeedback.length > 0 && (
                  <div className="alert alert-warning">
                    <ul className="list-disc pl-5">
                      {spellingFeedback.map((issue, i) => (
                        <li key={i}>
                          {issue.message}
                          {issue.replacements.length > 0 && (
                            <>
                              {' '}
                              → <strong>{issue.replacements.join(', ')}</strong>
                            </>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 flex items-center gap-3">
              {!submitted && (
                <button
                  className="btn btn-primary"
                  disabled={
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

              {submitted && isCorrect === true && (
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
                    <div className="text-sm">Incorrect — better luck next time.</div>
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
