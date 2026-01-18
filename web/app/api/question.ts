import { apiFetch } from '~/lib/api';
import type { ApiQuestion, SubmitResponse } from '~/types/question';

export const questionApi = {
  getNext: (lessonId: string) => {
    return apiFetch<ApiQuestion>(`/questions/lesson/${lessonId}/next`);
  },

  getList: (lessonId: string) => {
    return apiFetch<ApiQuestion[]>(`/questions/lesson/${lessonId}`);
  },

  submitAnswer: (questionId: number, selectedOptionId: number | null) => {
    return apiFetch<SubmitResponse>(`/questions/${questionId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ selected_option_id: selectedOptionId }),
    });
  },
};
