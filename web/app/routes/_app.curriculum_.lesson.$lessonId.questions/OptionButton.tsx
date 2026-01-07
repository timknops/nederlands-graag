import React from 'react';
import type { ApiOption } from '~/types/question';

type OptionFeedback = {
  correct: boolean;
  chosen: boolean;
};

type OptionButtonProps = {
  option: ApiOption;
  index: number;
  selected: boolean;
  disabled?: boolean;
  onSelect: () => void;
  feedback?: OptionFeedback;
};


function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ');
}

export default function OptionButton({
  option,
  index,
  selected,
  disabled,
  onSelect,
  feedback,
}: OptionButtonProps) {
  const base = 'btn w-full text-left justify-start transition-colors duration-150';

  // Determine state classes in a clear, non-nested way
  const feedbackState = feedback
    ? feedback.correct
      ? 'btn-success text-white'
      : feedback.chosen && !feedback.correct
      ? 'btn-error text-white'
      : 'btn-ghost'
    : null;

  const idleState = !feedback
    ? selected
      ? 'btn-primary text-white border-0 hover:bg-primary hover:text-white'
      : disabled
      ? 'opacity-70 cursor-not-allowed'
      : 'bg-base-100 border border-base-300 shadow-sm hover:bg-base-100/95'
    : null;

  const classes = cn(base, feedbackState ?? idleState);

  const letterBgClass = selected ? 'bg-white text-primary' : 'bg-base-100 text-base-content/80';

  const letter = String.fromCharCode(65 + (index % 26));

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
            className={`w-8 h-8 flex items-center justify-center rounded-md font-semibold ${letterBgClass}`}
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