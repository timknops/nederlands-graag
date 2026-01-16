import { apiFetch } from '~/lib/api';
import type { ApiQuestion, SubmitResponse } from '~/types/question';

type SubmitPayload = { selected_option_id: number } | { written_answer: string };

export const questionApi = {
  getNext: (lessonId: string) => {
    return apiFetch<ApiQuestion>(`/questions/lesson/${lessonId}/next`);
  },

  submitAnswer: (questionId: number, payload: SubmitPayload) => {
    return apiFetch<SubmitResponse>(`/questions/${questionId}/submit`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
