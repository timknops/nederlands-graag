import type { LanguageLevel } from './curriculum';

export type UserRole = 'learner' | 'teacher';

export type Me = {
  username: string;
  email?: string;
  language_level?: LanguageLevel;
  active_role: UserRole;
  available_roles: UserRole[];
};
