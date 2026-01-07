export type ApiOption = {
  id: number;
  text: string;
  order?: number | null;
};

export type ApiQuestion = {
  id: number;
  text: string;
  kind?: string | null;
  target_level?: string | null;
  order?: number | null;
  is_active?: boolean;
  options: ApiOption[];
};

export type SubmitResponse = {
  is_correct: boolean;
  correct_option_id?: number | null;
  attempt_id?: number | null;
};

/* UI helper types */

export type OptionFeedback = {
  correct: boolean;
  chosen: boolean;
};

export type OptionButtonProps = {
  option: ApiOption;
  index: number;
  selected: boolean;
  disabled?: boolean;
  onSelect: () => void;
  feedback?: OptionFeedback;
};

export type QuestionCardProps = {
  lessonId: string;
  question: ApiQuestion;
  selectedOptionId: number | null;
  submitted: boolean;
  isCorrect: boolean | null;
  correctOptionId: number | null;
  isSubmitting: boolean;
  onSelect: (id: number) => void;
  onSubmit: () => void;
  onNext: () => void;
};