// ~/types/profile.ts
import type { LanguageLevel } from '~/types/curriculum';

export type LessonProgress = {
  lesson_id: number;
  lesson_title: string;
  progress: number;
  completed: boolean;
  completed_at: string | null;
};

export type UserProfile = {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  language_level: LanguageLevel;
  interface_language: string;
  native_language: string;
  learning_goals: string[];
  lesson_progress: LessonProgress[];
};

export type ProfileTab = 'profile' | 'progress';

export type ProfileUpdatePayload = {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  native_language: string;
  learning_goals: string[];
  language_level: LanguageLevel;
};

export type ProfileEditableField =
  | 'username'
  | 'email'
  | 'first_name'
  | 'last_name'
  | 'native_language'
  | 'language_level'
  | 'learning_goals';

export type ProfileEditableValue = string | string[];

export type CurrentUser = { username: string; email?: string } | null;
