import { useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { LANGUAGE_LEVELS, type LanguageLevel } from '~/types/curriculum';
import { curriculumApi } from '~/api/curriculum';
import ErrorState from '~/components/ErrorState';
import ThemeRow from './ThemeRow';

export default function Curriculum() {
  const [searchParams, setSearchParams] = useSearchParams();
  const languageLevel = (searchParams.get('language_level') ?? '') as LanguageLevel | '';
  const hideCompleted = searchParams.get('hide_completed') === 'true';

  const setLanguageLevel = (value: string) => {
    setSearchParams((prev) => {
      if (value) prev.set('language_level', value);
      else prev.delete('language_level');
      return prev;
    });
  };

  const setHideCompleted = (value: boolean) => {
    setSearchParams((prev) => {
      if (value) prev.set('hide_completed', 'true');
      else prev.delete('hide_completed');
      return prev;
    });
  };

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['curriculum', { languageLevel, hideCompleted }],
    queryFn: () => curriculumApi.getWithProgress({ languageLevel, hideCompleted }),
  });

  return (
    <main className="flex flex-col gap-8 p-8">
      <section className="flex flex-col items-center justify-start pt-16 px-4">
        <h1 className="text-4xl font-semibold pb-6 text-center">Find your lesson</h1>
        <div className="w-full max-w-lg flex items-center gap-2">
          <label className="input input-lg flex-1" htmlFor="lesson-search">
            <span className="sr-only">Search lessons</span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="w-6 h-6 mr-2 opacity-50"
            >
              <path
                fillRule="evenodd"
                d="M10.5 3.75a6.75 6.75 0 1 0 0 13.5 6.75 6.75 0 0 0 0-13.5ZM2.25 10.5a8.25 8.25 0 1 1 14.59 5.28l4.69 4.69a.75.75 0 1 1-1.06 1.06l-4.69-4.69A8.25 8.25 0 0 1 2.25 10.5Z"
                clipRule="evenodd"
              />
            </svg>
            <input id="lesson-search" type="search" required placeholder="Search lessons..." />
          </label>

          {/* Filter dropdown */}
          <div className="dropdown dropdown-end">
            <button
              tabIndex={0}
              type="button"
              className={`btn btn-lg btn-square ${languageLevel || hideCompleted ? 'btn-primary' : 'btn-soft'}`}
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

                {(languageLevel || hideCompleted) && (
                  <button
                    type="button"
                    className="btn btn-primary btn-soft btn-sm w-full"
                    onClick={() => {
                      setSearchParams((prev) => {
                        prev.delete('language_level');
                        prev.delete('hide_completed');
                        return prev;
                      });
                    }}
                  >
                    Clear filters
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {isLoading && (
        <div className="flex flex-col gap-8">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="px-12">
              {/* Theme title skeleton */}
              <div className="skeleton h-6 w-48 mb-4" />
              {/* Lesson cards skeleton */}
              <div className="flex gap-4 overflow-hidden">
                {[...Array(12)].map((_, j) => (
                  <div key={j} className="w-56 shrink-0 first:ml-0">
                    <div className="skeleton h-32 w-full rounded-none rounded-t-box" />
                    <div className="skeleton h-2 w-full rounded-none" />
                    <div className="bg-base-200 rounded-b-box p-4 flex flex-col gap-3">
                      <div className="skeleton h-4 w-3/4" />
                      <div className="skeleton h-3 w-full" />
                      <div className="skeleton h-3 w-2/3" />
                      <div className="skeleton h-5 w-12 mt-1" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {error && (
        <ErrorState
          message="We couldn't load the curriculum. Please check your connection and try again."
          onRetry={() => refetch()}
        />
      )}

      {data?.items.map((theme) => (
        <ThemeRow key={theme.id} theme={theme} />
      ))}
    </main>
  );
}
