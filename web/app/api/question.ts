import { apiFetch } from '~/lib/api';
import type { ApiQuestion, SubmitResponse, LessonGrade } from '~/types/question';

type SubmitPayload = { selected_option_id: number } | { written_answer: string };

export const questionApi = {
  getNext: (lessonId: string) => {
    return apiFetch<ApiQuestion>(`/questions/lesson/${lessonId}/next`);
  },

  getList: (lessonId: string) => {
    return apiFetch<ApiQuestion[]>(`/questions/lesson/${lessonId}`);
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
