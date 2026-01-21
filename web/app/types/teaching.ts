export interface LearnerSummary {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  language_level: string;
  permission_status: string;
}

export interface LessonProgress {
  lesson_id: number;
  lesson_title: string;
  theme_title: string;
  language_level: string;
  progress: number;
  completed: boolean;
  completed_at: string | null;
  has_feedback: boolean;
}

export interface AttemptFeedback {
  feedback_text: string;
  created_at: string;
  updated_at: string;
}

export interface AttemptReview {
  attempt_id: number;
  question_id: number;
  question_text: string;
  question_kind: string;
  answer_display: string;
  correct_answer_display: string;
  is_correct: boolean;
  answered_at: string;
  feedback: AttemptFeedback | null;
}

export interface LessonReview {
  lesson_id: number;
  lesson_title: string;
  learner_id: number;
  learner_username: string;
  progress: number;
  completed: boolean;
  attempts: AttemptReview[];
}

export interface FeedbackItem {
  attempt_id: number;
  feedback_text: string;
}

export interface FeedbackBatchRequest {
  feedback_items: FeedbackItem[];
}

export interface FeedbackOut {
  attempt_id: number;
  feedback_text: string;
  created_at: string;
  updated_at: string;
}

export interface FeedbackBatchResponse {
  created_count: number;
  updated_count: number;
  feedback: FeedbackOut[];
}
