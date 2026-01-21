import { apiFetch } from '~/lib/api';
import type { ApiLessonItem, ApiQuestion, LessonGrade, SubmitResponse } from '~/types/question';

type SubmitPayload = { selected_option_id: number } | { written_answer: string };

export const questionApi = {
  getNext: (lessonId: string) => {
    return apiFetch<ApiQuestion>(`/questions/lesson/${lessonId}/next`);
  },

  getNextItem: (lessonId: string) => {
    return apiFetch<ApiLessonItem>(`/questions/lesson/${lessonId}/next-item`);
  },

  getList: (lessonId: string) => {
    return apiFetch<ApiQuestion[]>(`/questions/lesson/${lessonId}`);
  },

  getItems: (lessonId: string) => {
    return apiFetch<ApiLessonItem[]>(`/questions/lesson/${lessonId}/items`);
  },

  getGrade: (lessonId: string) => {
    return apiFetch<LessonGrade>(`/questions/lesson/${lessonId}/grade`);
  },

  submitAnswer: (questionId: number, payload: SubmitPayload) => {
    return apiFetch<SubmitResponse>(`/questions/${questionId}/submit`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  retakeLesson: (lessonId: string) => {
    return apiFetch<{ detail: string }>(`/questions/lesson/${lessonId}/retake`, {
      method: 'POST',
    });
  },
};
