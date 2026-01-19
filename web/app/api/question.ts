import { apiFetch } from '~/lib/api';
import type { ApiQuestion, SubmitResponse, LessonGrade } from '~/types/question';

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

  submitAnswer: (questionId: number, selectedOptionId: number | null) => {
    return apiFetch<SubmitResponse>(`/questions/${questionId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ selected_option_id: selectedOptionId }),
    });
  },
};
