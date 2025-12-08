import { LANGUAGE_LEVELS, type LanguageLevel } from '~/types/curriculum';

interface FilterButtonProps {
  languageLevel: LanguageLevel | '';
  hideCompleted: boolean;
  setLanguageLevel: (value: string) => void;
  setHideCompleted: (value: boolean) => void;
  onClearFilters: () => void;
}

export default function FilterButton({
  languageLevel,
  hideCompleted,
  setLanguageLevel,
  setHideCompleted,
  onClearFilters,
}: FilterButtonProps) {
  const hasActiveFilters = languageLevel || hideCompleted;

  return (
    <div className="dropdown dropdown-end">
      <button
        tabIndex={0}
        type="button"
        className={`btn btn-lg btn-square ${hasActiveFilters ? 'btn-primary' : 'btn-soft'}`}
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75"
          />
        </svg>
      </button>
      <div className="dropdown-content z-10 mt-2 shadow-xl bg-base-100 rounded-xl w-56 border border-base-300">
        <div className="px-3 py-2 border-b border-base-300">
          <span className="text-xs font-medium uppercase tracking-wide text-base-content/50">Filters</span>
        </div>

        <div className="p-3 flex flex-col gap-4">
          <div>
            <span className="text-sm font-medium mb-1.5 block">Level</span>
            <select
              className="select select-bordered select-sm w-full"
              value={languageLevel}
              onChange={(e) => setLanguageLevel(e.target.value)}
            >
              <option value="">All levels</option>
              {LANGUAGE_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-sm font-medium">Hide completed</span>
            <input
              type="checkbox"
              className="toggle toggle-sm toggle-primary"
              checked={hideCompleted}
              onChange={(e) => setHideCompleted(e.target.checked)}
            />
          </label>

          {hasActiveFilters && (
            <button type="button" className="btn btn-primary btn-soft btn-sm w-full" onClick={onClearFilters}>
              Clear filters
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
