import { useMemo, useState } from 'react';

type LearningGoalsEditorProps = {
  goals: string[];
  onChange: (next: string[]) => void;
};

const GOAL_OPTIONS = [
  'Daily conversation',
  'Work communication',
  'Study / university',
  'Writing improvement',
  'NT2 exam preparation',
] as const;

export default function LearningGoalsEditor({ goals, onChange }: LearningGoalsEditorProps) {
  const [open, setOpen] = useState(false);
  const [customGoal, setCustomGoal] = useState('');

  const selected = useMemo(() => goals ?? [], [goals]);

  const customSelected = useMemo(() => {
    const defaults = new Set(GOAL_OPTIONS);
    return selected.filter((g) => !defaults.has(g as (typeof GOAL_OPTIONS)[number]));
  }, [selected]);

  const toggleGoal = (goal: string) => {
    const next = selected.includes(goal) ? selected.filter((g) => g !== goal) : [...selected, goal];
    onChange(next);
  };

  const addCustomGoal = () => {
    const trimmed = customGoal.trim();
    if (!trimmed) return;

    const exists = selected.some((g) => g.toLowerCase() === trimmed.toLowerCase());
    if (exists) {
      setCustomGoal('');
      return;
    }

    onChange([...selected, trimmed]);
    setCustomGoal('');
  };

  const removeGoal = (goal: string) => {
    onChange(selected.filter((g) => g !== goal));
  };

  return (
    <>
      <div className="md:col-span-2">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-base font-semibold">Learning goals</h3>
        </div>

        <div className="flex flex-wrap gap-2">
          {selected.length === 0 ? (
            <span className="text-sm opacity-70">No learning goals selected.</span>
          ) : (
            selected.map((goal) => (
              <span key={goal} className="badge badge-outline px-4 py-3 text-sm">
                {goal}
              </span>
            ))
          )}
        </div>

        <div className="mt-3">
          <button type="button" className="btn btn-sm btn-primary" onClick={() => setOpen(true)}>
            Edit
          </button>
        </div>
      </div>

      <dialog className={`modal ${open ? 'modal-open' : ''}`}>
        <div className="modal-box">
          <h3 className="text-lg font-semibold">Edit learning goals</h3>
          <p className="mt-1 text-sm opacity-70">Select / deselect or add your own.</p>

          <div className="mt-4 flex flex-col gap-3">
            {GOAL_OPTIONS.map((goal) => (
              <label key={goal} className="label cursor-pointer">
                <span className="label-text">{goal}</span>
                <input
                  type="checkbox"
                  className="checkbox checkbox-primary"
                  checked={selected.includes(goal)}
                  onChange={() => toggleGoal(goal)}
                />
              </label>
            ))}
          </div>

          <div className="mt-5">
            <p className="mb-2 text-sm font-medium">Custom goal</p>
            <div className="flex gap-2">
              <input
                className="input input-bordered input-sm w-full"
                value={customGoal}
                placeholder="Type your own goal…"
                onChange={(e) => setCustomGoal(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomGoal();
                  }
                }}
              />
              <button type="button" className="btn btn-sm btn-primary" onClick={addCustomGoal}>
                Add
              </button>
            </div>

            {customSelected.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {customSelected.map((g) => (
                  <button
                    key={g}
                    type="button"
                    className="badge badge-outline hover:border-error hover:text-error hover:bg-error/10 px-3 py-2 text-sm transition-colors"
                    onClick={() => removeGoal(g)}
                    title="Remove"
                  >
                    {g}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="modal-action">
            <button type="button" className="btn btn-sm btn-primary" onClick={() => setOpen(false)}>
              Done
            </button>
          </div>
        </div>

        <form method="dialog" className="modal-backdrop">
          <button onClick={() => setOpen(false)}>close</button>
        </form>
      </dialog>
    </>
  );
}
