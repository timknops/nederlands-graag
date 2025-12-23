export const LANGUAGE_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
export type LanguageLevel = (typeof LANGUAGE_LEVELS)[number];

export const EXERCISE_TYPES = ['multiple_choice', 'dialogue', 'listening', 'writing'] as const;
export type ExerciseType = (typeof EXERCISE_TYPES)[number];

export interface Lesson {
  id: number;
  title: string;
  description: string;
  language_level: LanguageLevel;
  progress: number;
  completed: boolean;
}

export interface Exercise {
  id: number;
  title: string;
  exercise_type: ExerciseType;
  progress: number;
  completed: boolean;
}

export interface ThemeSummary {
  id: number;
  title: string;
  description: string;
}

export interface Theme {
  id: number;
  title: string;
  description: string;
  progress: number;
  completed: boolean;
  lessons: Lesson[];
}

export interface CurriculumResponse {
  items: Theme[];
  count: number;
}

export interface LessonDetail extends Lesson {
  theme: ThemeSummary;
  exercises: Exercise[];
}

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
