import { type ReactElement, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import type { OnboardingData } from '~/types/onboarding';

import NativeLanguage from '~/routes/onboarding/steps/NativeLanguage';
import InterfaceLanguage from '~/routes/onboarding/steps/InterfaceLanguage';
import LanguageLevel from '~/routes/onboarding/steps/LanguageLevel';
import LearningGoals from '~/routes/onboarding/steps/LearningGoals';
import TeacherPermission from '~/routes/onboarding/steps/TeacherPermission';
import Summary from '~/routes/onboarding/steps/Summary';

import { onboardingApi } from '~/api/onboarding';

export default function OnboardingWizard() {
  const [step, setStep] = useState(0);

  const [formData, setFormData] = useState<OnboardingData>({
    nativeLanguage: 'en',
    interfaceLanguage: 'en',
    languageLevel: 'A0',
    learningGoals: [],
    teacherPermission: false,
  });

  const steps: ReactElement[] = [
    <NativeLanguage key="step-1" data={formData} setData={setFormData} />,
    <InterfaceLanguage key="step-2" data={formData} setData={setFormData} />,
    <LanguageLevel key="step-3" data={formData} setData={setFormData} />,
    <LearningGoals key="step-4" data={formData} setData={setFormData} />,
    <TeacherPermission key="step-5" data={formData} setData={setFormData} />,
    <Summary key="step-6" data={formData} />,
  ];

  const { mutate, isPending, isError, error, isSuccess } = useMutation({
    mutationFn: () => onboardingApi.update(formData),
  });

  const handleFinish = () => {
    mutate(); // trigger the PATCH request -- Annoying Tim :)
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="max-w-xl w-full px-4">
        {/* Steps Indicator */}
        <div className="steps mb-8 flex justify-center">
          <ul className="steps">
            {steps.map((_, index) => (
              <li key={index} className={`step ${step >= index ? 'step-primary' : ''}`} />
            ))}
          </ul>
        </div>

        {/* Card*/}
        <div className="card bg-base-100 shadow-xl">
          <div className="card-body">{steps[step]}</div>
        </div>

        {/* Error Alert */}
        {isError && (
          <div className="mt-4 alert alert-error">
            <span>{(error as Error)?.message || 'Failed to save onboarding.'}</span>
          </div>
        )}

        {/* Success Message */}
        {isSuccess && (
          <div className="mt-4 alert alert-success">
            <span>Onboarding saved successfully!</span>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex justify-between mt-6">
          {step > 0 && (
            <button className="btn" onClick={() => setStep(step - 1)} disabled={isPending}>
              Back
            </button>
          )}

          {step < steps.length - 1 ? (
            <button className="btn btn-primary" onClick={() => setStep(step + 1)} disabled={isPending}>
              Next
            </button>
          ) : (
            <button className="btn btn-success" onClick={handleFinish} disabled={isPending}>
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
