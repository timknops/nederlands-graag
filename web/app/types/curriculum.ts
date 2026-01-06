export const LANGUAGE_LEVELS = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
export type LanguageLevel = (typeof LANGUAGE_LEVELS)[number];

export const THEME_SORT_OPTIONS = [
  { value: 'most_progress', label: 'Most progress' },
  { value: 'most_lessons', label: 'Most lessons' },
  { value: 'least_lessons', label: 'Least lessons' },
  { value: 'alphabetical', label: 'A-Z' },
  { value: 'alphabetical_desc', label: 'Z-A' },
] as const;
export type ThemeSortOption = (typeof THEME_SORT_OPTIONS)[number]['value'];

export interface Lesson {
  id: number;
  title: string;
  description: string;
  language_level: LanguageLevel;
}

export interface LessonWithProgress extends Lesson {
  progress: number;
  completed: boolean;
}

export interface Theme {
  id: number;
  title: string;
  description: string;
  completed_lessons_count: number;
  lessons_count: number;
}

export interface Themes {
  items: Theme[];
  count: number;
}

export interface ThemeWithLessons {
  id: number;
  title: string;
  description: string;
  lessons: LessonWithProgress[];
}

// Type alias for API compatibility
export type Lessons = ThemeWithLessons;

export interface LessonSearchResult {
  id: number;
  title: string;
  description: string;
  language_level: LanguageLevel;
  progress: number;
  completed: boolean;
  theme: {
    id: number;
    title: string;
    description: string;
  };
}

export interface SearchResponse {
  items: LessonSearchResult[];
  count: number;
}
