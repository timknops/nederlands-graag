import React, { useMemo, useState } from 'react';
import { useParams } from 'react-router';

type ApiOption = { id: number; text: string; order?: number };
type ApiQuestion = {
  id: number;
  text: string;
  kind?: string;
  target_level?: string;
  order?: number;
  is_active?: boolean;
  options: ApiOption[];
};

export default function LessonQuestionsPage() {
  const { lessonId } = useParams<{ lessonId: string }>();

  // Hardcoded API-shaped question
  const question: ApiQuestion = {
    id: 3601,
    text: 'Student others condition',
    kind: 'mcq',
    target_level: 'C1',
    order: 1,
    is_active: true,
    options: [
      { id: 12643, text: 'Issue teacher relate individual', order: 1 },
      { id: 12644, text: 'Different generation', order: 2 },
      { id: 12645, text: 'Score something major indicate', order: 3 },
    ],
  };

  // local demo
  const sortedOptions = useMemo(
    () => [...question.options].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [question.options]
  );
  const demoCorrectOptionId = sortedOptions[0]?.id ?? null;

  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  const onSelect = (id: number) => {
    if (submitted) return;
    setSelectedOptionId(id);
  };

  const onSubmit = () => {
    if (selectedOptionId == null) return;
    const correct = selectedOptionId === demoCorrectOptionId;
    setIsCorrect(correct);
    setSubmitted(true);
  };

  return (
    <main className="bg-base-200 min-h-screen flex items-start justify-center p-8">
      <div className="w-full max-w-2xl">
        <div className="card bg-base-100 shadow-md">
          <div className="card-body">
            <div className="mb-2 flex items-baseline justify-between">
              <div>
                <h1 className="text-2xl font-semibold">Practice — Lesson {lessonId ?? ''}</h1>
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
                          correct: demoCorrectOptionId === opt.id,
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

                {submitted && isCorrect && (
                  <div className="alert alert-success shadow-sm">
                    <div>
                      <span className="font-medium">Correct!</span>
                      <div className="text-sm">Goed gedaan — dat is het juiste antwoord.</div>
                    </div>
                  </div>
                )}

                {submitted && isCorrect === false && (
                  <div className="alert alert-error shadow-sm">
                    <div>
                      <span className="font-medium">Incorrect</span>
                      <div className="text-sm">Helaas — probeer het nog eens of bekijk de uitleg.</div>
                    </div>
                  </div>
                )}
              </div>

              {submitted && (
                <div className="mt-4 text-sm text-base-content/70">
                  temp tesst
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}


function OptionButton({
  option,
  index,
  selected,
  disabled,
  onSelect,
  feedback,
}: {
  option: ApiOption;
  index: number;
  selected: boolean;
  disabled?: boolean;
  onSelect: () => void;
  feedback?: { correct: boolean; chosen: boolean } | undefined;
}) {
  let classes = 'btn w-full text-left justify-start';
  if (selected && !feedback) classes += ' btn-outline btn-primary';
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

  const letter = String.fromCharCode(65 + (index % 26)); // 0 -> A, 1 -> B, etc.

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