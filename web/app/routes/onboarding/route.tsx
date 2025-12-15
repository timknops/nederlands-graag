import { type ReactElement, useState } from 'react';
import type { OnboardingData } from '~/types/onboarding';

import NativeLanguage from '~/routes/onboarding/steps/NativeLanguage';
import InterfaceLanguage from '~/routes/onboarding/steps/InterfaceLanguage';
import LanguageLevel from '~/routes/onboarding/steps/LanguageLevel';
import Goals from '~/routes/onboarding/steps/Goals';
import TeacherPermission from '~/routes/onboarding/steps/TeacherPermission';
import Summary from '~/routes/onboarding/steps/Summary';

export default function OnboardingWizard() {
  // Tracks which step the user currently is on
  const [step, setStep] = useState(0); // useState lets a component remember a value

  // Create one state object that contains all onboarding info
  const [formData, setFormData] = useState<OnboardingData>({
    nativeLanguage: '',
    interfaceLanguage: '',
    level: '',
    goals: [],
    teacherPermission: false,
  });

  // Steps are stored in an array
  const steps: ReactElement[] = [
    // Keys help React remember which component is which, without React gets confused
    <NativeLanguage key="step-1" data={formData} setData={setFormData} />,
    <InterfaceLanguage key="step-2" data={formData} setData={setFormData} />,
    <LanguageLevel key="step-3" data={formData} setData={setFormData} />,
    <Goals key="step-4" data={formData} setData={setFormData} />,
    <TeacherPermission key="step-5" data={formData} setData={setFormData} />,
    <Summary key="step-6" data={formData} />,
  ];

  async function handleFinish() {
    console.log('Onboarding completed with data:', formData);

    // Send the collected onboarding data to the backend
    try {
      const response = await fetch('http://localhost:8000/api/v1/users/onboarding', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          native_language: formData.nativeLanguage,
          interface_language: formData.interfaceLanguage,
          level: formData.level,
          goals: formData.goals,
          teacher_permission: formData.teacherPermission,
        }),
      });

      const result = await response.json();
      console.log('Onboarding saved:', result);
    } catch (error) {
      console.error('Error saving onboarding:', error);
    }
  }

  return (
    <div className="max-w-xl mx-auto py-10">
      {/* Step indicators at the top showing progress */}
      <div className="steps mb-8">
        <ul className="steps">
          {/* Highlight each step dot current step is reached */}
          <li className={`step ${step >= 0 ? 'step-primary' : ''}`}></li>
          <li className={`step ${step >= 1 ? 'step-primary' : ''}`}></li>
          <li className={`step ${step >= 2 ? 'step-primary' : ''}`}></li>
          <li className={`step ${step >= 3 ? 'step-primary' : ''}`}></li>
          <li className={`step ${step >= 4 ? 'step-primary' : ''}`}></li>
          <li className={`step ${step >= 5 ? 'step-primary' : ''}`}></li>
        </ul>
      </div>

      {/* Show the current step component */}
      <div className="card bg-base-100 shadow-xl p-6">{steps[step]}</div>

      {/* Navigation buttons to go forward/back between steps */}
      <div className="flex justify-between mt-6">
        {/* Show the Back button only if we're past the first step */}
        {step > 0 && (
          // Go to the next step
          <button className="btn" onClick={() => setStep(step - 1)}>
            Back
          </button>
        )}

        {/* If not on last step, show the "Next" button */}
        {step < steps.length - 1 ? (
          // Go to the next step
          <button className="btn btn-primary" onClick={() => setStep(step + 1)}>
            Next
          </button>
        ) : (
          // Final button triggers the submit function
          <button className="btn btn-success" onClick={handleFinish}>
            Finish
          </button>
        )}
      </div>
    </div>
  );
}
