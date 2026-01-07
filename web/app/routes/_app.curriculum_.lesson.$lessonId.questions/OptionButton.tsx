import React from 'react';

type ApiOption = { id: number; text: string; order?: number };

export default function OptionButton({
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