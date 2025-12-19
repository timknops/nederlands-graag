import { THEME_SORT_OPTIONS, type ThemeSortOption } from '~/types/curriculum';

interface FilterButtonProps {
  sortOption: ThemeSortOption;
  hideCompleted: boolean;
  setSortOption: (value: ThemeSortOption) => void;
  setHideCompleted: (value: boolean) => void;
}

export default function FilterButton({
  sortOption,
  hideCompleted,
  setSortOption,
  setHideCompleted,
}: FilterButtonProps) {
  const hasActiveFilters = sortOption !== 'most_progress' || hideCompleted;

  return (
    <div className="dropdown dropdown-end">
      <button
        tabIndex={0}
        type="button"
        className={`btn btn-lg btn-square ${hasActiveFilters ? 'btn-primary' : 'btn-soft'}`}
      >
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75"
          />
        </svg>
      </button>
      <div className="dropdown-content bg-base-100 border-base-300 z-10 mt-2 w-48 rounded-xl border shadow-xl">
        <div className="flex flex-col p-1">
          <span className="text-base-content/50 px-2 py-2 text-xs tracking-wide uppercase">Sort by</span>
          {THEME_SORT_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`btn btn-sm btn-block justify-start gap-2 ${
                sortOption === option.value ? 'btn-soft btn-primary' : 'btn-ghost'
              }`}
              onMouseDown={() => setSortOption(option.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  setSortOption(option.value);
                  e.preventDefault();
                }
              }}
            >
              <input
                type="radio"
                name="sort-option"
                className="radio radio-primary radio-xs pointer-events-none"
                checked={sortOption === option.value}
                readOnly
              />
              {option.label}
            </button>
          ))}

          <div className="border-base-300 my-1 border-t" />

          <button
            type="button"
            className="hover:bg-base-200 flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-1.5"
            onClick={() => setHideCompleted(!hideCompleted)}
          >
            <span className="text-sm select-none">Hide completed</span>
            <input
              type="checkbox"
              className="toggle toggle-sm toggle-primary pointer-events-none"
              checked={hideCompleted}
              tabIndex={-1}
              readOnly
            />
          </button>
        </div>
      </div>
    </div>
  );
}
