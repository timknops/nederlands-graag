import type { AttemptReview } from '~/types/teaching';

interface QuestionCardProps {
  attempt: AttemptReview;
  index: number;
  feedbackValue: string;
  onFeedbackChange: (value: string) => void;
}

export function QuestionCard({ attempt, index, feedbackValue, onFeedbackChange }: QuestionCardProps) {
  const accentColor = attempt.is_correct ? 'bg-success' : 'bg-error';

  return (
    <div className="card card-side bg-base-200 overflow-hidden">
      <div className={`w-1.5 shrink-0 ${accentColor}`} />
      <div className="flex flex-1 flex-col p-5">
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="bg-base-300 flex h-7 w-7 items-center justify-center rounded-full text-sm font-medium">
              {index}
            </span>
            <QuestionTypeBadge kind={attempt.question_kind} />
            <CorrectnessBadge isCorrect={attempt.is_correct} />
            {attempt.feedback && <HasFeedbackBadge />}
          </div>
          <span className="text-base-content/40 text-xs">{new Date(attempt.answered_at).toLocaleString()}</span>
        </div>

        {/* Question */}
        <p className="mt-3 font-medium">{attempt.question_text}</p>

        {/* Answers */}
        <AnswerDisplay attempt={attempt} />

        {/* Feedback */}
        <FeedbackInput feedbackValue={feedbackValue} onFeedbackChange={onFeedbackChange} />
      </div>
    </div>
  );
}

function CorrectnessBadge({ isCorrect }: { isCorrect: boolean }) {
  return (
    <span className={`badge badge-sm ${isCorrect ? 'badge-success' : 'badge-error'}`}>
      {isCorrect ? 'Correct' : 'Incorrect'}
    </span>
  );
}

function QuestionTypeBadge({ kind }: { kind: string }) {
  const label = kind === 'writing' ? 'Writing' : 'Multiple Choice';
  return <span className="badge badge-ghost badge-sm">{label}</span>;
}

function HasFeedbackBadge() {
  return <span className="badge badge-info badge-outline badge-sm">Has feedback</span>;
}

function AnswerDisplay({ attempt }: { attempt: AttemptReview }) {
  return (
    <div className="bg-base-300/50 mt-4 grid gap-2 rounded-lg p-3 text-sm sm:grid-cols-2">
      <div>
        <span className="text-base-content/50 block text-xs tracking-wide uppercase">Learner&apos;s answer</span>
        <span className={`font-medium ${attempt.is_correct ? 'text-success' : 'text-error'}`}>
          {attempt.answer_display}
        </span>
      </div>
      {!attempt.is_correct && (
        <div>
          <span className="text-base-content/50 block text-xs tracking-wide uppercase">Correct answer</span>
          <span className="text-success font-medium">{attempt.correct_answer_display}</span>
        </div>
      )}
    </div>
  );
}

interface FeedbackInputProps {
  feedbackValue: string;
  onFeedbackChange: (value: string) => void;
}

function FeedbackInput({ feedbackValue, onFeedbackChange }: FeedbackInputProps) {
  return (
    <div className="mt-4">
      <label className="text-base-content/60 mb-1.5 block text-xs font-medium tracking-wide uppercase">
        Feedback
        <textarea
          className="textarea textarea-bordered mt-1.5 w-full text-sm font-normal tracking-normal normal-case"
          rows={2}
          placeholder="Add feedback for this question..."
          value={feedbackValue}
          onChange={(e) => onFeedbackChange(e.target.value)}
        />
      </label>
    </div>
  );
}
