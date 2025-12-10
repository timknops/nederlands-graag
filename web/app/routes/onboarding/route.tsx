import { type ReactElement, useState } from 'react';
import type { OnboardingData } from '~/types/onboarding';

import InterfaceLanguage from '~/routes/onboarding/steps/InterfaceLanguage';
import LanguageLevel from '~/routes/onboarding/steps/LanguageLevel';
import Goals from '~/routes/onboarding/steps/Goals';
import TeacherPermission from '~/routes/onboarding/steps/TeacherPermission';
import Summary from '~/routes/onboarding/steps/Summary';

export default function OnboardingWizard() {
  const [step, setStep] = useState(0);

  const [formData, setFormData] = useState<OnboardingData>({
    interfaceLanguage: '',
    level: '',
    goals: [],
    teacherPermission: false,
  });

  const steps: ReactElement[] = [
    <InterfaceLanguage key="step-1" data={formData} setData={setFormData} />,
    <LanguageLevel key="step-2" data={formData} setData={setFormData} />,
    <Goals key="step-3" data={formData} setData={setFormData} />,
    <TeacherPermission key="step-4" data={formData} setData={setFormData} />,
    <Summary key="step-5" data={formData} />,
  ];

  async function handleFinish() {
    console.log('Onboarding completed with data:', formData);
  }

  return (
    <div className="max-w-xl mx-auto py-10">
      <div className="steps mb-8">
        <ul className="steps">
          <li className={`step ${step >= 0 ? 'step-primary' : ''}`}></li>
          <li className={`step ${step >= 1 ? 'step-primary' : ''}`}></li>
          <li className={`step ${step >= 2 ? 'step-primary' : ''}`}></li>
          <li className={`step ${step >= 3 ? 'step-primary' : ''}`}></li>
          <li className={`step ${step >= 4 ? 'step-primary' : ''}`}></li>
        </ul>
      </div>

      <div className="card bg-base-100 shadow-xl p-6">{steps[step]}</div>

      <div className="flex justify-between mt-6">
        {step > 0 && (
          <button className="btn" onClick={() => setStep(step - 1)}>
            Back
          </button>
        )}

        {step < steps.length - 1 ? (
          <button className="btn btn-primary" onClick={() => setStep(step + 1)}>
            Next
          </button>
        ) : (
          <button className="btn btn-success" onClick={handleFinish}>
            Finish
          </button>
        )}
      </div>
    </div>
  );
}
