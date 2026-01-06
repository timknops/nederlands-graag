import { apiFetch } from '~/lib/api';
import type { Lessons, SearchResponse, Themes, ThemeSortOption } from '~/types/curriculum';

export interface ThemeFilters {
  sort?: ThemeSortOption;
  hideCompleted?: boolean;
  limit?: number;
  offset?: number;
}

export interface SearchFilters {
  query: string;
  hideCompleted?: boolean;
  limit?: number;
  offset?: number;
}

export const curriculumApi = {
  getThemes: (filters: ThemeFilters = {}) => {
    const params = new URLSearchParams();
    if (filters.sort) params.set('sort', filters.sort);
    if (filters.hideCompleted) params.set('hide_completed', 'true');
    if (filters.limit) params.set('limit', String(filters.limit));
    if (filters.offset) params.set('offset', String(filters.offset));

    const query = params.toString();
    return apiFetch<Themes>(`/curriculum${query ? `?${query}` : ''}`);
  },

  searchLessons: (filters: SearchFilters) => {
    const params = new URLSearchParams();
    params.set('q', filters.query);
    if (filters.hideCompleted) params.set('hide_completed', 'true');
    if (filters.limit) params.set('limit', String(filters.limit));
    if (filters.offset) params.set('offset', String(filters.offset));

    return apiFetch<SearchResponse>(`/curriculum/lessons/search?${params.toString()}`);
  },

  getLessonsInTheme: (themeId: string) => {
    return apiFetch<Lessons>(`/curriculum/themes/${themeId}/lessons`);
  },
};
