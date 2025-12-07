import { useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { type LanguageLevel } from '~/types/curriculum';
import { curriculumApi } from '~/api/curriculum';
import ErrorState from '~/components/ErrorState';
import ThemeRow from './ThemeRow';
import FilterButton from './FilterButton';
import SearchBar from './SearchBar';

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
          <SearchBar />

          <FilterButton
            languageLevel={languageLevel}
            hideCompleted={hideCompleted}
            setLanguageLevel={setLanguageLevel}
            setHideCompleted={setHideCompleted}
            onClearFilters={() => {
              setSearchParams((prev) => {
                prev.delete('language_level');
                prev.delete('hide_completed');
                return prev;
              });
            }}
          />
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
