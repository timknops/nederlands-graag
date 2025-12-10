import type { OnboardingData } from '~/types/onboarding';

type Props = {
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

export default function LanguageLevel({ data, setData }: Props) {
  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">What is your Dutch level?</h2>

      <div className="flex flex-col gap-3">
        {LEVELS.map(({ value, label }) => (
          <label key={value} className="label cursor-pointer">
            <span className="label-text font-medium">{label}</span>
            <input
              type="radio"
              className="radio checked:bg-primary"
              checked={data.level === value}
              onChange={() => setData({ ...data, level: value })}
            />
          </label>
        ))}
      </div>
    </div>
  );
}
