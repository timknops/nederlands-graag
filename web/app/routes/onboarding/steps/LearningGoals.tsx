import type { OnboardingData } from '~/types/onboarding';

type LearningGoalsProps = {
  data: OnboardingData;
  setData: (data: OnboardingData) => void;
};

export default function LearningGoals({ data, setData }: LearningGoalsProps) {
  const goalOptions = [
    'Daily conversation',
    'Work communication',
    'Study / university',
    'Writing improvement',
    'NT2 exam preparation',
  ];

  function toggleGoal(goal: string) {
    const updatedGoals = data.learningGoals.includes(goal)
      ? data.learningGoals.filter((g) => g !== goal)
      : [...data.learningGoals, goal];

    setData({ ...data, learningGoals: updatedGoals });
  }

  return (
    <>
      <h2 className="card-title mb-4 text-2xl">What are your learning goals?</h2>

      <div className="flex flex-col gap-3">
        {goalOptions.map((goal) => (
          <label key={goal} className="label cursor-pointer">
            <span className="label-text">{goal}</span>
            <input
              type="checkbox"
              className="checkbox"
              checked={data.learningGoals.includes(goal)}
              onChange={() => toggleGoal(goal)}
            />
          </label>
        ))}
      </div>
    </>
  );
}
