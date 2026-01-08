import { apiFetch } from '~/lib/api';
import type { OnboardingData, OnboardingResponse } from '~/types/onboarding';

export const onboardingApi = {
  update: (payload: OnboardingData) =>
    apiFetch<OnboardingResponse>('/users/onboarding', {
      method: 'PATCH',
      body: JSON.stringify({
        native_language: payload.nativeLanguage,
        interface_language: payload.interfaceLanguage,
        language_level: payload.languageLevel,
        learning_goals: payload.learningGoals,
        teacher_permission: payload.teacherPermission,
        teacher_emails: payload.teacherEmails,
      }),
    }),
};
