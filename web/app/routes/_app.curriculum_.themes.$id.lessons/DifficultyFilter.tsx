import { accentColors } from './LessonCard';

export type DifficultyFilter = 'all' | 'recommended' | 'comfort' | 'stretch' | 'challenge';

export const DEFAULT_DIFFICULTY_FILTER: DifficultyFilter = 'all';

const FILTER_OPTIONS: { value: DifficultyFilter; label: string; color?: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'comfort', label: 'Below your level', color: accentColors.easy },
  { value: 'recommended', label: 'Your level', color: accentColors.current },
  { value: 'stretch', label: '+1 level', color: accentColors.stretch },
  { value: 'challenge', label: '+2 levels', color: accentColors.challenging },
];

interface DifficultyFilterProps {
  value: DifficultyFilter;
  onChange: (value: DifficultyFilter) => void;
  hideCompleted: boolean;
  onHideCompletedChange: (value: boolean) => void;
}

export default function DifficultyFilterBar({
  value,
  onChange,
  hideCompleted,
  onHideCompletedChange,
}: DifficultyFilterProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="join">
        {FILTER_OPTIONS.map((option) => {
          const isActive = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              className={`btn btn-sm join-item gap-1.5 ${isActive ? 'btn-active btn-primary' : ''}`}
            >
              {option.color && <span className={`h-2.5 w-2.5 rounded-full ${option.color}`} />}
              {option.label}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => onHideCompletedChange(!hideCompleted)}
        className={`btn btn-sm gap-1.5 ${hideCompleted ? 'btn-success' : ''}`}
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          {hideCompleted ? (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
            />
          ) : (
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          )}
        </svg>
        {hideCompleted ? 'Hiding completed' : 'Hide completed'}
      </button>
    </div>
  );
}
