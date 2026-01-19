import { apiFetch } from '~/lib/api';
import type {
  FeedbackBatchRequest,
  FeedbackBatchResponse,
  LearnerSummary,
  LessonProgress,
  LessonReview,
} from '~/types/teaching';

export const teachingApi = {
  getLearners: () => apiFetch<LearnerSummary[]>('/teaching/learners'),

  getLearnerLessons: (learnerId: number) => apiFetch<LessonProgress[]>(`/teaching/learners/${learnerId}/lessons`),

  getLessonReview: (learnerId: number, lessonId: number) =>
    apiFetch<LessonReview>(`/teaching/learners/${learnerId}/lessons/${lessonId}/review`),

  submitFeedback: (learnerId: number, lessonId: number, payload: FeedbackBatchRequest) =>
    apiFetch<FeedbackBatchResponse>(`/teaching/learners/${learnerId}/lessons/${lessonId}/feedback`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
