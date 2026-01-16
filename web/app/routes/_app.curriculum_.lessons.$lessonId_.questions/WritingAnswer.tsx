import { useState } from 'react';
import type { SpellingIssue } from '~/types/question';

type WritingAnswerProps = {
  disabled: boolean;
  referenceText?: string | null;
  spellingFeedback?: SpellingIssue[];
  onSubmit: (text: string) => void;
};

export default function WritingAnswer({ disabled, referenceText, spellingFeedback, onSubmit }: WritingAnswerProps) {
  const [text, setText] = useState('');

  return (
    <div className="space-y-4">
      {referenceText && (
        <div className="alert alert-info">
          <span className="font-medium">Example:</span>
          <span className="ml-2">{referenceText}</span>
        </div>
      )}

      <textarea
        className="textarea textarea-bordered min-h-[120px] w-full"
        value={text}
        disabled={disabled}
        onChange={(e) => setText(e.target.value)}
        placeholder="Write your answer here..."
      />

      <button className="btn btn-primary" disabled={disabled || text.trim() === ''} onClick={() => onSubmit(text)}>
        Submit
      </button>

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
  );
}
