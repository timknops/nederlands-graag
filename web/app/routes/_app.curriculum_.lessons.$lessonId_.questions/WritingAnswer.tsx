import type { SpellingIssue } from '~/types/question';

type WritingAnswerProps = {
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;

  submitted: boolean;
  isCorrect: boolean | null;

  spellingFeedback?: SpellingIssue[];
  referenceText?: string | null;
};

export default function WritingAnswer({
  value,
  disabled,
  onChange,
  submitted,
  isCorrect,
  spellingFeedback,
  referenceText,
}: WritingAnswerProps) {
  return (
    <div className="space-y-4">
      <textarea
        className="textarea textarea-bordered min-h-[120px] w-full"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Write your answer here..."
      />

      {spellingFeedback && spellingFeedback.length > 0 && (
        <div
          className={`rounded-md border px-4 py-3 text-sm ${
            isCorrect ? 'border-base-300 text-base-content/80' : 'border-warning text-warning'
          }`}
        >
          <ul className="list-disc space-y-1 pl-5">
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

      {submitted && isCorrect === false && referenceText && (
        <div className="rounded-md border border-purple-300 bg-purple-50 px-4 py-3 text-purple-900">
          <span className="font-medium">Correct answer:</span> {referenceText}
        </div>
      )}
    </div>
  );
}
