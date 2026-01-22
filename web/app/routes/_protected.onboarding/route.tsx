import { type ReactElement, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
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

  // setup API call to save onboarding info
  // `mutate` triggers the API call
  // using react-query to run and track the state of the request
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

  const [direction, setDirection] = useState<1 | -1>(1);
  const progressPercent = Math.round((step / (steps.length - 1)) * 100);

  return (
    <div className="bg-base-200 flex min-h-screen items-center justify-center py-12">
      <div className="w-full max-w-xl px-4">
        {/* Steps indicator */}
        {step > 0 && (
          <div className="mb-8">
            <div className="mb-2 h-2 w-full rounded-full bg-gray-300">
              <motion.div
                className="bg-primary h-2 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
              />
            </div>
            <p className="text-center text-sm">{progressPercent}% completed</p>
          </div>
        )}

        {/* Card container for step content */}
        <div className="card bg-base-100 overflow-hidden shadow-xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -40 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="card-body"
            >
              {steps[step]}
            </motion.div>
          </AnimatePresence>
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
        <div className="mt-6 flex items-center justify-between">
          {/* Back button */}
          {step > 0 ? (
            <button
              className="btn"
              onClick={() => {
                setDirection(-1);
                setStep(step - 1);
              }}
              disabled={isPending}
            >
              Back
            </button>
          ) : (
            <div className="flex-1" />
          )}

          {/* Next / Finish button */}
          {step < steps.length - 1 ? (
            <button
              className="btn btn-primary"
              onClick={() => {
                setDirection(1);
                setStep(step + 1);
              }}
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
