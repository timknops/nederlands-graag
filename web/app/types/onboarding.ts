export type LanguageCode = 'en' | 'nl' | 'ua';
export type LanguageLevelCode = 'A0' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export interface OnboardingData {
  nativeLanguage: LanguageCode;
  interfaceLanguage: LanguageCode;
  languageLevel: LanguageLevelCode;
  learningGoals: string[];
  teacherPermission: boolean;
  teacherEmails?: string[];
  onboardingCompleted?: boolean;
}

export interface OnboardingResponse {
  id: number;
  language_level: LanguageLevelCode;
  learning_goals: string[];
}
