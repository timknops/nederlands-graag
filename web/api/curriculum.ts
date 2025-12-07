import { apiFetch } from '~/lib/api';
import type { CurriculumResponse, LanguageLevel } from '~/types/curriculum';

export interface CurriculumFilters {
  languageLevel?: LanguageLevel | '';
  hideCompleted?: boolean;
}

export const curriculumApi = {
  getWithProgress: (filters: CurriculumFilters = {}) => {
    const params = new URLSearchParams();
    if (filters.languageLevel) params.set('language_level', filters.languageLevel);
    if (filters.hideCompleted) params.set('hide_completed', 'true');

    const query = params.toString();
    return apiFetch<CurriculumResponse>(`/curriculum/with-progress${query ? `?${query}` : ''}`);
  },
};
