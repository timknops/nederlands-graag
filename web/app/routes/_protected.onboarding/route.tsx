import { type ReactElement, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import type { OnboardingData } from '~/types/onboarding';

import NativeLanguage from '~/routes/_protected.onboarding/steps/NativeLanguage';
import InterfaceLanguage from '~/routes/_protected.onboarding/steps/InterfaceLanguage';
import LanguageLevel from '~/routes/_protected.onboarding/steps/LanguageLevel';
import LearningGoals from '~/routes/_protected.onboarding/steps/LearningGoals';
import TeacherPermission from '~/routes/_protected.onboarding/steps/TeacherPermission';
import Summary from '~/routes/_protected.onboarding/steps/Summary';
import Welcome from '~/routes/_protected.onboarding/steps/Welcome';

import { onboardingApi } from '~/api/onboarding';

export default function OnboardingWizard() {
  // router navigation
  const navigate = useNavigate();

  const queryClient = useQueryClient();

  // track current step of wizard
  const [step, setStep] = useState(0);

  // store all onboarding form data
  const [formData, setFormData] = useState<OnboardingData>({
    nativeLanguage: 'en',
    interfaceLanguage: 'en',
    languageLevel: 'A0',
    learningGoals: [],
  });

  // define all steps of the wizard
  const steps: ReactElement[] = [
    <Welcome key="step-0" />,
    <NativeLanguage key="step-1" data={formData} setData={setFormData} />,
    <InterfaceLanguage key="step-2" data={formData} setData={setFormData} />,
    <LanguageLevel key="step-3" data={formData} setData={setFormData} />,
    <LearningGoals key="step-4" data={formData} setData={setFormData} />,
    <TeacherPermission key="step-5" data={formData} setData={setFormData} />,
    <Summary key="step-6" data={formData} />,
  ];

  const { mutate, isPending, isError, error, isSuccess } = useMutation({
    mutationFn: () => onboardingApi.update({ ...formData, onboardingCompleted: true }),
    onSuccess: async () => {
      queryClient.setQueryData(['onboardingStatus'], { completed: true });
      await queryClient.invalidateQueries({ queryKey: ['currentUser'] });

      setTimeout(() => {
        navigate('/curriculum', { replace: true });
      }, 3000);
    },
  });

  return (
    <div className="bg-base-200 flex min-h-screen items-center justify-center py-12">
      <div className="w-full max-w-xl px-4">
        {/* Steps indicator */}
        {step > 0 && (
          <div className="steps mb-8 flex justify-center">
            <ul className="steps">
              {steps.map((_, index) => (
                <li key={index} className={`step ${step >= index ? 'step-primary' : ''}`} />
              ))}
            </ul>
          </div>
        )}
        {/* Card container for step content */}
        <div className="card bg-base-100 shadow-xl">
          <div className="card-body">{steps[step]}</div>
        </div>

        {/* Error alert if API fails */}
        {isError && (
          <div className="alert alert-error mt-4">
            <span>{(error as Error)?.message || 'Failed to save onboarding.'}</span>
          </div>
        )}

        {/* Success message after finish */}
        {isSuccess && (
          <div className="alert alert-success mt-4">
            <span>Onboarding saved! Redirecting…</span>
          </div>
        )}

        {/* Navigation buttons */}
        <div className="mt-6 flex justify-between">
          {/* Back button */}
          {step > 0 && (
            <button className="btn" onClick={() => setStep(step - 1)} disabled={isPending}>
              Back
            </button>
          )}

          {/* Next / Finish button */}
          {step < steps.length - 1 ? (
            <button
              className="btn btn-primary"
              onClick={() => setStep(step + 1)}
              disabled={isPending} // disable while loading
            >
              {step === 0 ? 'Start onboarding' : 'Next'}
            </button>
          ) : (
            <button
              className="btn btn-success"
              onClick={() => mutate()}
              disabled={isPending || isSuccess} // disable after success
            >
              {isPending ? (
                <>
                  <span className="loading loading-spinner loading-xs mr-2" />
                  Saving…
                </>
              ) : (
                'Finish'
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
