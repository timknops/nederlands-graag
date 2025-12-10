import type { OnboardingData } from '~/types/onboarding';

type Props = {
  data: OnboardingData;
  setData: (data: OnboardingData) => void;
};

export default function LanguageLevel({ data, setData }: Props) {
  const levels = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">What is your Dutch level?</h2>

      <div className="flex flex-col gap-3">
        {levels.map((level) => (
          <label key={level} className="label cursor-pointer">
            <span className="label-text">{level}</span>
            <input
              type="radio"
              className="radio checked:bg-primary"
              checked={data.level === level}
              onChange={() => setData({ ...data, level })}
            />
          </label>
        ))}
      </div>
    </div>
  );
}
