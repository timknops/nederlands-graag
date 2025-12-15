// This describes what my onboarding data looks like, helps TypeScript catch mistakes
export type OnboardingData = {
  nativeLanguage: string;
  interfaceLanguage: string;
  level: string;
  goals: string[];
  teacherPermission: boolean;
};
