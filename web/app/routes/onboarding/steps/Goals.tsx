import type { OnboardingData } from '~/types/onboarding';

type Props = {
  data: OnboardingData;
  setData: (data: OnboardingData) => void;
};

export default function Goals({ data, setData }: Props) {
  const goalOptions = [
    'Daily conversation',
    'Work communication',
    'Study / university',
    'Writing improvement',
    'NT2 exam preparation',
  ];

  function toggleGoal(goal: string) {
    const updatedGoals = data.goals.includes(goal) ? data.goals.filter((g) => g !== goal) : [...data.goals, goal];

    setData({ ...data, goals: updatedGoals });
  }

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">What are your learning goals?</h2>

      <div className="flex flex-col gap-3">
        {goalOptions.map((goal) => (
          <label key={goal} className="label cursor-pointer">
            <span className="label-text">{goal}</span>
            <input
              type="checkbox"
              className="checkbox"
              checked={data.goals.includes(goal)}
              onChange={() => toggleGoal(goal)}
            />
          </label>
        ))}
      </div>
    </div>
  );
}
