export type ApiOption = {
  id: number;
  text: string;
  order: number;
};

export type ApiQuestion = {
  id: number;
  title?: string | null;
  text: string;
  kind: string;
  order: number;
  is_active: boolean;
  options: ApiOption[];
};

export type ApiLessonItem = ApiQuestion;

export type SubmitResponse = {
  is_correct: boolean;
  correct_option_id?: number | null;
  attempt_id: number;
};

export type LessonGrade = {
  total_questions: number;
  attempted: number;
  correct: number;
  percent: number;
};
