import { useQuery } from '@tanstack/react-query';
import type { CurriculumResponse } from 'types/curriculum';
import ThemeRow from './Themerow';

export default function Curriculum() {
  const { data, isLoading, error } = useQuery<CurriculumResponse>({
    queryKey: ['curriculum'],
    queryFn: async () => {
      const res = await fetch('http://localhost:8000/api/v1/curriculum/with-progress');
      if (!res.ok) throw new Error('Failed to fetch curriculum');
      return res.json();
    },
  });

  return (
    <main className="flex flex-col gap-8 p-8">
      <section className="flex flex-col items-center justify-start pt-16 px-4">
        <h1 className="text-4xl font-semibold pb-6 text-center">Find your lesson</h1>
        <form className="w-full max-w-lg flex flex-col items-center">
          <label className="input input-lg w-full" htmlFor="lesson-search">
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
        </form>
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
        <div className="alert alert-error">
          <span>Failed to load curriculum</span>
        </div>
      )}

      {data?.items.map((theme) => (
        <ThemeRow key={theme.id} theme={theme} />
      ))}
    </main>
  );
}
