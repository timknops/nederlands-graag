import type { LanguageLevelCode, OnboardingData } from '~/types/onboarding';

type LanguageLevelProps = {
  data: OnboardingData;
  setData: (data: OnboardingData) => void;
};

const LEVELS = [
  { value: 'A0', label: 'Elementary (A0)' },
  { value: 'A1', label: 'Beginner (A1)' },
  { value: 'A2', label: 'Pre-Intermediate (A2)' },
  { value: 'B1', label: 'Intermediate (B1)' },
  { value: 'B2', label: 'Upper-Intermediate (B2)' },
  { value: 'C1', label: 'Advanced (C1)' },
  { value: 'C2', label: 'Proficient (C2)' },
];

export default function LanguageLevel({ data, setData }: LanguageLevelProps) {
  return (
    <>
      <h2 className="card-title text-2xl mb-4">What is your Dutch level?</h2>

      <div className="flex flex-col gap-3">
        {LEVELS.map(({ value, label }) => (
          <label key={value} className="label cursor-pointer">
            <span className="label-text font-medium">{label}</span>
            <input
              type="radio"
              className="radio checked:bg-primary"
              checked={data.languageLevel === value}
              onChange={() => setData({ ...data, languageLevel: value as LanguageLevelCode })}
            />
          </label>
        ))}
      </div>
    </>
  );
}
