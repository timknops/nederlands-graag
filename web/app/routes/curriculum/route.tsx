import { useSearchParams } from 'react-router';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useEffect, useRef, useCallback } from 'react';
import { type LanguageLevel } from '~/types/curriculum';
import { curriculumApi } from '~/api/curriculum';
import ErrorState from '~/components/ErrorState';
import ThemeRow from './ThemeRow';
import FilterButton from './FilterButton';
import SearchBar from './SearchBar';
import SearchResultCard from './SearchResultCard';
import FilterBadge from '~/components/FilterBadge';

const PAGE_SIZE = 3;
const SEARCH_PAGE_SIZE = 20;

// Flag to scroll to top only on page reload (JS reloads), not on SPA navigation
let hasInitialized = false;

export default function Curriculum() {
  const [searchParams, setSearchParams] = useSearchParams();
  const languageLevel = (searchParams.get('language_level') ?? '') as LanguageLevel | '';
  const hideCompleted = searchParams.get('hide_completed') === 'true';
  const searchQuery = searchParams.get('q') ?? '';
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const isSearchMode = searchQuery.trim().length > 0;

  // Scroll to top on page reload (browser tries to restore scroll position)
  useEffect(() => {
    if (!hasInitialized) {
      hasInitialized = true;
      window.scrollTo(0, 0);
    }
  }, []);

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

  const setSearchQuery = useCallback(
    (value: string) => {
      setSearchParams((prev) => {
        if (value.trim()) prev.set('q', value);
        else prev.delete('q');
        return prev;
      });
    },
    [setSearchParams]
  );

  // Browse mode query (themes with lessons)
  const browseQuery = useInfiniteQuery({
    queryKey: ['curriculum', { languageLevel, hideCompleted }],
    queryFn: ({ pageParam = 0 }) =>
      curriculumApi.getWithProgress({
        languageLevel,
        hideCompleted,
        limit: PAGE_SIZE,
        offset: pageParam,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      const totalFetched = allPages.length * PAGE_SIZE;
      return totalFetched < lastPage.count ? totalFetched : undefined;
    },
    staleTime: 1000 * 60 * 5,
    enabled: !isSearchMode,
  });

  // Search mode query
  const searchQueryResult = useInfiniteQuery({
    queryKey: ['curriculum-search', { searchQuery, languageLevel, hideCompleted }],
    queryFn: ({ pageParam = 0 }) =>
      curriculumApi.searchLessons({
        query: searchQuery,
        languageLevel,
        hideCompleted,
        limit: SEARCH_PAGE_SIZE,
        offset: pageParam,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      const totalFetched = allPages.length * SEARCH_PAGE_SIZE;
      return totalFetched < lastPage.count ? totalFetched : undefined;
    },
    staleTime: 1000 * 60 * 5,
    enabled: isSearchMode,
  });

  const activeQuery = isSearchMode ? searchQueryResult : browseQuery;
  const { isLoading, error, fetchNextPage, hasNextPage, isFetchingNextPage } = activeQuery;

  // Intersection observer for infinite scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 }
    );

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current);
    }

    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  const themes = browseQuery.data?.pages.flatMap((page) => page.items) ?? [];
  const searchResults = searchQueryResult.data?.pages.flatMap((page) => page.items) ?? [];
  const searchResultCount = searchQueryResult.data?.pages[0]?.count ?? 0;

  return (
    <main className="flex flex-col px-2 pt-4 md:px-8 md:pt-8">
      <section className="flex flex-col items-center justify-start pt-16 px-4 pb-8 md:pb-0">
        <h1 className="text-4xl font-semibold pb-6 text-center">Find your lesson</h1>
        <div className="w-full max-w-lg flex items-center gap-2">
          <SearchBar value={searchQuery} onChange={setSearchQuery} />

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

        {/* Active filter badges - always reserve space to prevent layout shift */}
        <div className="flex flex-wrap gap-2 pt-4 justify-center min-h-11">
          {languageLevel && <FilterBadge label={`Level: ${languageLevel}`} onClear={() => setLanguageLevel('')} />}
          {hideCompleted && <FilterBadge label="Hiding completed" onClear={() => setHideCompleted(false)} />}
        </div>
      </section>

      {isLoading && (
        <div className="flex flex-col gap-8">
          {isSearchMode ? (
            <div className="w-full max-w-7xl mx-auto px-4">
              <div className="flex flex-col gap-4">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="flex bg-base-200 rounded-box overflow-hidden">
                    <div className="skeleton animate-pulse w-40 sm:w-48 h-32 rounded-none shrink-0" />
                    <div className="p-4 flex flex-col gap-2 flex-1 justify-center">
                      <div className="skeleton h-3 w-20" />
                      <div className="skeleton h-4 w-3/4" />
                      <div className="skeleton h-3 w-full" />
                      <div className="skeleton h-5 w-12 mt-1" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            [...Array(3)].map((_, i) => (
              <div key={i} className="px-12">
                <div className="skeleton animate-pulse h-6 w-48 mb-4" />
                <div className="flex gap-4 overflow-hidden">
                  {[...Array(12)].map((_, j) => (
                    <div key={j} className="w-56 shrink-0 first:ml-0">
                      <div className="skeleton animate-pulse h-32 w-full rounded-none rounded-t-box" />
                      <div className="skeleton animate-pulse h-2 w-full rounded-none" />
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
            ))
          )}
        </div>
      )}

      {error && (
        <ErrorState
          message={
            isSearchMode
              ? "We couldn't complete your search. Please try again."
              : "We couldn't load the curriculum. Please check your connection and try again."
          }
          onRetry={() => activeQuery.refetch()}
        />
      )}

      {/* Search Results */}
      {isSearchMode && !isLoading && !error && (
        <section className="w-full max-w-7xl mx-auto px-4">
          <p className="text-base-content/60 pb-6 text-sm">
            {searchResultCount === 0 ? (
              'No lessons found'
            ) : (
              <>
                Found <span className="font-semibold">{searchResultCount}</span> lesson
                {searchResultCount === 1 ? '' : 's'}
              </>
            )}
          </p>
          <div className="flex flex-col gap-4">
            {searchResults.map((lesson) => (
              <SearchResultCard key={lesson.id} lesson={lesson} />
            ))}
          </div>
        </section>
      )}

      {/* Browse Mode - Theme Rows */}
      {!isSearchMode && !isLoading && !error && (
        <div className="flex flex-col gap-8">
          {themes.map((theme) => (
            <ThemeRow key={theme.id} theme={theme} />
          ))}
        </div>
      )}

      <div ref={loadMoreRef} className="h-10" />

      {isFetchingNextPage && (
        <div className="flex justify-center py-4">
          <span className="loading loading-spinner loading-md" />
        </div>
      )}
    </main>
  );
}
