import React, { useMemo, useState, useEffect } from 'react';
import { useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { questionApi } from '~/api/question';
import type { ApiQuestion } from '~/types/question';

export default function LessonQuestionsPage() {
  const { lessonId } = useParams<{ lessonId: string }>();

  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [correctOptionId, setCorrectOptionId] = useState<number | null>(null);

  // Fetch the next question for the lesson
  const { data: question, isLoading, error, refetch, isFetching } = useQuery<ApiQuestion, Error>({
    queryKey: ['questions', 'next', lessonId],
    queryFn: async () => questionApi.getNext(lessonId!),
    enabled: !!lessonId,
    retry: false,
  });

  // Clear local selection/feedback when a new question arrives
  useEffect(() => {
    setSelectedOptionId(null);
    setSubmitted(false);
    setIsCorrect(null);
    setCorrectOptionId(null);
  }, [question?.id]);

  // Sort options defensively by `order`
  const sortedOptions = useMemo(
    () => (question ? [...question.options].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)) : []),
    [question]
  );

  // For now we don't submit answers to backend; just local state
  const onSelect = (id: number) => {
    if (submitted) return;
    setSelectedOptionId(id);
  };

  // Local submit stub (no POST yet)
  const onSubmit = () => {
    if (selectedOptionId == null) return;
    // mark as submitted for UI feedback; backend  will replace later
    setSubmitted(true);
    setIsCorrect(null);
    setCorrectOptionId(null);
  };

  // Loading
  if (isLoading || isFetching) {
    return (
      <main className="bg-base-200 min-h-screen flex items-center justify-center p-8">
        <span className="loading loading-spinner loading-lg" />
      </main>
    );
  }

  // Handle API errors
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
                      disabled={false}
                      feedback={feedback}
                      onSelect={() => onSelect(opt.id)}
                    />
                  );
                })}
              </div>

              <div className="mt-6 flex items-center gap-3">
                <button
                  className={`btn btn-primary ${selectedOptionId == null ? 'btn-disabled' : ''}`}
                  disabled={selectedOptionId == null || submitted}
                  onClick={onSubmit}
                >
                  Submit
                </button>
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
  let classes = 'btn w-full text-left justify-start';
  if (selected && !feedback) classes += ' btn-primary text-white';
  if (disabled && !feedback) classes += ' opacity-70 cursor-not-allowed';
  if (feedback) {
    if (feedback.correct) {
      classes += ' btn-success text-white';
    } else if (feedback.chosen && !feedback.correct) {
      classes += ' btn-error text-white';
    } else {
      classes += ' btn-ghost';
    }
  } else {
    classes += ' btn-ghost';
  }

  const letter = String.fromCharCode(65 + (index % 26));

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
          <div className={`w-8 h-8 flex items-center justify-center rounded-md font-semibold ${selected ? 'bg-primary text-white' : 'bg-base-200 text-base-content/70'}`}>
            {letter}
          </div>
          <div>{option.text}</div>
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