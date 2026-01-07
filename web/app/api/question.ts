import { apiFetch } from '~/lib/api';
import type { ApiQuestion } from '~/types/question';

export const questionApi = {
  getNext: (lessonId: string) => {
    return apiFetch<ApiQuestion>(`/questions/lesson/${lessonId}/next`);
  },
};