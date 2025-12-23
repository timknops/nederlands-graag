import { apiFetch } from '~/lib/api';
import type { CurriculumResponse, LanguageLevel, LessonDetail, SearchResponse } from '~/types/curriculum';

export interface CurriculumFilters {
  languageLevel?: LanguageLevel | '';
  hideCompleted?: boolean;
  limit?: number;
  offset?: number;
}

export interface SearchFilters extends CurriculumFilters {
  query: string;
}

export const curriculumApi = {
  getWithProgress: (filters: CurriculumFilters = {}) => {
    const params = new URLSearchParams();
    if (filters.languageLevel) params.set('language_level', filters.languageLevel);
    if (filters.hideCompleted) params.set('hide_completed', 'true');
    if (filters.limit) params.set('limit', String(filters.limit));
    if (filters.offset) params.set('offset', String(filters.offset));

    const query = params.toString();
    return apiFetch<CurriculumResponse>(`/curriculum/with-progress${query ? `?${query}` : ''}`);
  },

  searchLessons: (filters: SearchFilters) => {
    const params = new URLSearchParams();
    params.set('q', filters.query);
    if (filters.languageLevel) params.set('language_level', filters.languageLevel);
    if (filters.hideCompleted) params.set('hide_completed', 'true');
    if (filters.limit) params.set('limit', String(filters.limit));
    if (filters.offset) params.set('offset', String(filters.offset));

    return apiFetch<SearchResponse>(`/curriculum/lessons/search?${params.toString()}`);
  },

  // Straightforward api fetch using the passed lessonId
  getLessonDetail: (lessonId: number) => apiFetch<LessonDetail>(`/curriculum/lessons/${lessonId}`),
};
