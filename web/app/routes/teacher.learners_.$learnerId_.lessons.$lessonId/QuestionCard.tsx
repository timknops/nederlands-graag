import type { AttemptReview } from '~/types/teaching';

interface QuestionCardProps {
  attempt: AttemptReview;
  index: number;
  feedbackValue: string;
  onFeedbackChange: (value: string) => void;
}

export function QuestionCard({ attempt, index, feedbackValue, onFeedbackChange }: QuestionCardProps) {
  return (
    <div className="bg-base-200 rounded-box p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge badge-neutral">Q{index}</span>
            <CorrectnessBadge isCorrect={attempt.is_correct} />
            {attempt.feedback && <HasFeedbackBadge />}
          </div>
          <p className="mt-3 text-lg">{attempt.question_text}</p>
        </div>
      </div>

      <AnswerDisplay attempt={attempt} />

      <FeedbackInput
        feedbackValue={feedbackValue}
        onFeedbackChange={onFeedbackChange}
        answeredAt={attempt.answered_at}
      />
    </div>
  );
}

function CorrectnessBadge({ isCorrect }: { isCorrect: boolean }) {
  if (isCorrect) {
    return (
      <span className="badge badge-success gap-1">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2}
          stroke="currentColor"
          className="size-3"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
        </svg>
        Correct
      </span>
    );
  }

  return (
    <span className="badge badge-error gap-1">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        strokeWidth={2}
        stroke="currentColor"
        className="size-3"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
      </svg>
      Incorrect
    </span>
  );
}

function HasFeedbackBadge() {
  return (
    <span className="badge badge-info badge-outline gap-1">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        strokeWidth={2}
        stroke="currentColor"
        className="size-3"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 0 1 .865-.501 48.172 48.172 0 0 0 3.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018Z"
        />
      </svg>
      Has feedback
    </span>
  );
}

function AnswerDisplay({ attempt }: { attempt: AttemptReview }) {
  return (
    <div className="mt-4 space-y-2">
      <div className="flex items-center gap-2">
        <span className="text-base-content/60 text-sm font-medium">Learner's answer:</span>
        <span className={`font-medium ${attempt.is_correct ? 'text-success' : 'text-error'}`}>
          {attempt.answer_display}
        </span>
      </div>
      {!attempt.is_correct && (
        <div className="flex items-center gap-2">
          <span className="text-base-content/60 text-sm font-medium">Correct answer:</span>
          <span className="text-success font-medium">{attempt.correct_answer_display}</span>
        </div>
      )}
    </div>
  );
}

interface FeedbackInputProps {
  feedbackValue: string;
  onFeedbackChange: (value: string) => void;
  answeredAt: string;
}

function FeedbackInput({ feedbackValue, onFeedbackChange, answeredAt }: FeedbackInputProps) {
  return (
    <div className="form-control mt-4">
      <label className="label">
        <span className="label-text font-medium">Your feedback</span>
        <span className="label-text-alt text-base-content/60">{new Date(answeredAt).toLocaleString()}</span>
      </label>
      <textarea
        className="textarea textarea-bordered h-24"
        placeholder="Add feedback for this question..."
        value={feedbackValue}
        onChange={(e) => onFeedbackChange(e.target.value)}
      />
    </div>
  );
}
