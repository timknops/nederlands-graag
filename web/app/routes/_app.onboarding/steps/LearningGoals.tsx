import { useState } from 'react';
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

  const MAX_CUSTOM_LENGTH = 50;
  const [otherVisible, setOtherVisible] = useState(false); // show input only when Other clicked
  const [otherGoal, setOtherGoal] = useState(''); // input for custom goal

  // predefined goals
  function toggleGoal(goal: string) {
    const updatedGoals = data.learningGoals.includes(goal)
      ? data.learningGoals.filter((g) => g !== goal) // remove if checked
      : [...data.learningGoals, goal]; // add if not checked
    setData({ ...data, learningGoals: updatedGoals });
  }

  // show Other input box
  function handleOtherClick() {
    setOtherVisible(true);
    if (!data.learningGoals.some((g) => !goalOptions.includes(g))) {
      setOtherGoal(''); // clear previous custom goal
    }
  }

  // add the custom goal
  function addOtherGoal() {
    const trimmed = otherGoal.trim();
    if (!trimmed) return;
    setData({
      ...data,
      learningGoals: [...data.learningGoals.filter((g) => goalOptions.includes(g)), trimmed],
    });
    setOtherGoal(''); // clear input
    setOtherVisible(false); // hide input after adding
  }

  // remove the custom goal
  function removeOtherGoal() {
    setData({
      ...data,
      learningGoals: data.learningGoals.filter((g) => goalOptions.includes(g)),
    });
    setOtherVisible(false);
    setOtherGoal('');
  }

  // remaining characters
  const remainingChars = MAX_CUSTOM_LENGTH - otherGoal.length;
  const isAddDisabled = !otherGoal.trim() || otherGoal.length > MAX_CUSTOM_LENGTH;

  return (
    <>
      <h2 className="card-title mb-4 text-2xl">What are your learning goals?</h2>

      <div className="flex flex-col gap-3">
        {/* Predefined goals as checkboxes */}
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

        {/* Other goal checkbox */}
        {!otherVisible && (
          <label className="label cursor-pointer">
            <span className="label-text font-medium">Other</span>
            <input
              type="checkbox"
              className="checkbox"
              checked={data.learningGoals.some((g) => !goalOptions.includes(g))}
              onChange={handleOtherClick}
            />
          </label>
        )}

        {/* Other goal input */}
        {otherVisible && (
          <div className="flex flex-col gap-1">
            <input
              type="text"
              className="input input-bordered"
              placeholder="Enter your personal goal"
              value={otherGoal}
              maxLength={MAX_CUSTOM_LENGTH}
              onChange={(e) => setOtherGoal(e.target.value)}
            />
            <div className="mt-1 flex justify-between">
              <span className="text-sm text-gray-500">{remainingChars} characters left</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={addOtherGoal}
                  disabled={isAddDisabled}
                >
                  Add
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={removeOtherGoal}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
        {/* Display custom goal as a badge */}
        {data.learningGoals
          .filter((g) => !goalOptions.includes(g))
          .map((goal) => (
            <span
              key={goal}
              className="badge flex items-center gap-1 border border-green-300 bg-green-100 text-green-800"
            >
              {goal}
              <button type="button" className="btn btn-xs btn-circle btn-ghost" onClick={removeOtherGoal}>
                X
              </button>
            </span>
          ))}
      </div>
    </>
  );
}
