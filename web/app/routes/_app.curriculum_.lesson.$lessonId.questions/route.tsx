import React, { useMemo, useState, useEffect } from 'react';
import { useParams } from 'react-router';
import { useQuery, useMutation } from '@tanstack/react-query';
import { questionApi } from '~/api/question';
import type { ApiQuestion, SubmitResponse } from '~/types/question';

export default function LessonQuestionsPage() {
  const { lessonId } = useParams<{ lessonId: string }>();

  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [correctOptionId, setCorrectOptionId] = useState<number | null>(null);

  // Local submission flag (used while POST is in-flight and while refetch runs)
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch the next question for the lesson
  const { data: question, isLoading, error, refetch, isFetching } = useQuery<ApiQuestion, Error>({
    queryKey: ['questions', 'next', lessonId],
    queryFn: async () => questionApi.getNext(lessonId!),
    enabled: !!lessonId,
    retry: false,
  });

  // When query returns a different question, clear local selection/feedback
  useEffect(() => {
    setSelectedOptionId(null);
    setSubmitted(false);
    setIsCorrect(null);
    setCorrectOptionId(null);
    setIsSubmitting(false);
  }, [question?.id]);

  // Sort options defensively by `order`
  const sortedOptions = useMemo(
    () => (question ? [...question.options].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)) : []),
    [question]
  );

  // Submit mutation (calls POST /questions/{id}/submit)
  const mutation = useMutation<SubmitResponse, Error, number | null>({
    mutationFn: async (selectedId) => {
      if (!question) throw new Error('No question loaded');
      return questionApi.submitAnswer(question.id, selectedId);
    },
    onSuccess: (res) => {
      // Show feedback
      setIsCorrect(Boolean(res.is_correct));
      setCorrectOptionId(res.correct_option_id ?? null);
      setSubmitted(true);
      // Do NOT auto-advance, user must click "Next"
    },
  });

  const onSelect = (id: number) => {
    // block selection while submitting or after submit
    if (submitted || isSubmitting) return;
    setSelectedOptionId(id);
  };

  const onSubmit = () => {
    if (isSubmitting || question == null) return;
    setIsSubmitting(true);
    mutation.mutate(selectedOptionId, {
      onSettled: () => {
        setIsSubmitting(false);
      },
    });
  };

  // Next button handler: fetch next unanswered question.
  // If there are none, the query's `error` will be set (404) and the component shows "Lesson complete".
  const onNext = async () => {
    setIsSubmitting(true);
    try {
      const res = await refetch();
      // If refetch returned data, query will update and useEffect will clear local UI.
      // If refetch set an error (e.g. 404), component will render the Lesson complete UI.
      // We don't need to manually clear UI here because useEffect([question?.id]) handles it.
      // But in case refetch returns data in `res.data`, ensure local UI is reset now:
      if (res.data) {
        setSelectedOptionId(null);
        setSubmitted(false);
        setIsCorrect(null);
        setCorrectOptionId(null);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Loading
  if (isLoading || isFetching) {
    return (
      <main className="bg-base-200 min-h-screen flex items-center justify-center p-8">
        <span className="loading loading-spinner loading-lg" />
      </main>
    );
  }

  // Handle API errors (including 404 = no questions left)
  if (error) {
    const status = (error as any)?.status;
    if (status === 404) {
      return (
        <main className="bg-base-200 min-h-screen flex items-start justify-center p-8">
          <div className="w-full max-w-2xl">
            <div className="card bg-base-100 shadow-md">
              <div className="card-body">
                <h2 className="text-xl font-semibold">Lesson complete</h2>
                <p className="text-base-content/70 mt-2">There are no more questions for this lesson.</p>
              </div>
            </div>
          </div>
        </main>
      );
    }

    return (
      <main className="bg-base-200 min-h-screen flex items-start justify-center p-8">
        <div className="w-full max-w-2xl">
          <div className="card bg-base-100 shadow-md">
            <div className="card-body">
              <h2 className="text-xl font-semibold">Failed to load question</h2>
              <p className="text-base-content/70 mt-2">{error instanceof Error ? error.message : 'Unknown error'}</p>
              <div className="mt-4">
                <button className="btn btn-sm" onClick={() => refetch()}>
                  Retry
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (!question) return null;

  return (
    <main className="bg-base-200 min-h-screen flex items-start justify-center p-8">
      <div className="w-full max-w-2xl">
        <div className="card bg-base-100 shadow-md">
          <div className="card-body">
            <div className="mb-2 flex items-baseline justify-between">
              <div>
                <h1 className="text-2xl font-semibold">Practice — Lesson {lessonId ?? ''}</h1>
                <p className="text-sm text-base-content/60">Multiple choice</p>
              </div>
            </div>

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
                          // Use backend-correct-id if available; otherwise fall back to local isCorrect for chosen option.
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
                {/* Submit: only available before submit */}
                {!submitted && (
                  <button
                    className={`btn btn-primary ${selectedOptionId == null ? 'btn-disabled' : ''}`}
                    disabled={selectedOptionId == null || isSubmitting}
                    onClick={onSubmit}
                  >
                    {isSubmitting ? 'Submitting...' : 'Submit'}
                  </button>
                )}

                {/* After submitting, show Next (to load next unanswered question) */}
                {submitted && (
                  <button
                    className="btn"
                    onClick={onNext}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Loading...' : 'Next'}
                  </button>
                )}

                {/* Feedback */}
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
                      <div className="text-sm">Incorrect — review and press Next to continue.</div>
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

/* OptionButton component */
function OptionButton({
  option,
  index,
  selected,
  disabled,
  onSelect,
  feedback,
}: {
  option: { id: number; text: string; order?: number };
  index: number;
  selected: boolean;
  disabled?: boolean;
  onSelect: () => void;
  feedback?: { correct: boolean; chosen: boolean } | undefined;
}) {
  // base classes
  let classes = 'btn w-full text-left justify-start';

  // Selected (no feedback): make it fully filled and match hover
  if (selected && !feedback) {
    classes += ' btn-primary text-white border-0 hover:bg-primary hover:text-white';
  } else if (disabled && !feedback) {
    classes += ' opacity-70 cursor-not-allowed';
  }

  // After submit: success / error / neutral states
  if (feedback) {
    if (feedback.correct) {
      classes = 'btn w-full text-left justify-start btn-success text-white';
    } else if (feedback.chosen && !feedback.correct) {
      classes = 'btn w-full text-left justify-start btn-error text-white';
    } else {
      classes = 'btn w-full text-left justify-start btn-ghost';
    }
  } else if (!selected) {
    // Unselected default (ghost) so hover shows blue
    classes += ' btn-ghost';
  }

  const letter = String.fromCharCode(65 + (index % 26));

  // Ensure text color is white when the button is filled (selected or feedback)
  const textColorClass =
    selected || (feedback && (feedback.correct || feedback.chosen)) ? 'text-white' : 'text-base-content';

  return (
    <button
      className={classes}
      onClick={() => {
        if (disabled) return;
        onSelect();
      }}
      aria-pressed={selected}
      disabled={disabled}
    >
      <div className="flex w-full items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className={`w-8 h-8 flex items-center justify-center rounded-md font-semibold ${
              selected ? 'bg-primary text-white' : 'bg-base-200 text-base-content/70'
            }`}
          >
            {letter}
          </div>
          <div className={textColorClass}>{option.text}</div>
        </div>

        {feedback?.chosen && (
          <div className="ml-2">
            {feedback.correct ? (
              <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            )}
          </div>
        )}
      </div>
    </button>
  );
}