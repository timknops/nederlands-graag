export type ApiOption = {
  id: number;
  text: string;
  order: number;
};

export type SpellingIssue = {
  offset: number;
  length: number;
  message: string;
  replacements: string[];
};

export type ApiQuestion = {
  id: number;
  text: string;
  kind: 'mcq' | 'writing';
  order: number;
  is_active: boolean;
  options: ApiOption[];
};

export type SubmitResponse = {
  is_correct: boolean;
  correct_option_id?: number | null;
  attempt_id: number;

  // writing
  spelling_feedback?: SpellingIssue[];
  reference_text?: string | null;
};
