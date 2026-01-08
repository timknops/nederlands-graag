import { useSearchParams } from 'react-router';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useEffect, useRef, useCallback, useState } from 'react';
import { THEME_SORT_OPTIONS, type ThemeSortOption } from '~/types/curriculum';
import { curriculumApi } from '~/api/curriculum';
import ErrorState from '~/components/ErrorState';
import FilterBadge from '~/components/FilterBadge';
import ThemeCard from './ThemeCard';
import FilterButton from './FilterButton';
import SearchBar from './SearchBar';

const CARD_MIN_WIDTH = 300;
const CARD_GAP = 16; // gap-4
const ROWS_PER_PAGE = 5;
const SEARCH_PAGE_SIZE = 20;

function getGridPageSize(): number {
  if (typeof window === 'undefined') return 18; // SSR fallback

  const windowWidth = window.innerWidth;
  const padding = windowWidth >= 768 ? 64 : 32;
  const containerWidth = windowWidth - padding;
  const columns = Math.max(1, Math.floor((containerWidth + CARD_GAP) / (CARD_MIN_WIDTH + CARD_GAP)));
  return columns * ROWS_PER_PAGE;
}

function useGridPageSize(): number {
  // Calculate once on mount, don't update on resize to avoid refetching when window is manually resized by the user
  const [pageSize] = useState(() => getGridPageSize());
  return pageSize;
}

// Flag to scroll to top only on page reload (JS reloads), not on SPA navigation
let hasInitialized = false;

export default function Curriculum() {
  const [searchParams, setSearchParams] = useSearchParams();
  const sortOption = (searchParams.get('sort') ?? 'most_progress') as ThemeSortOption;
  const hideCompleted = searchParams.get('hide_completed') === 'true';
  const searchQuery = searchParams.get('q') ?? '';
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const pageSize = useGridPageSize();

  const isSearchMode = searchQuery.trim().length > 0;

  // Scroll to top on page reload (browser tries to restore scroll position)
  useEffect(() => {
    if (!hasInitialized) {
      hasInitialized = true;
      window.scrollTo(0, 0);
    }
  }, []);

  const setSortOption = (value: ThemeSortOption) => {
    setSearchParams((prev) => {
      if (value && value !== 'most_progress') prev.set('sort', value);
      else prev.delete('sort');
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

  // Browse mode query (themes)
  const browseQuery = useInfiniteQuery({
    queryKey: ['curriculum', pageSize, sortOption, hideCompleted],
    queryFn: ({ pageParam = 0 }) =>
      curriculumApi.getThemes({
        sort: sortOption,
        hideCompleted,
        limit: pageSize,
        offset: pageParam,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      const totalFetched = allPages.length * pageSize;
      return totalFetched < lastPage.count ? totalFetched : undefined;
    },
    staleTime: 1000 * 60 * 5,
    enabled: !isSearchMode,
  });

  // Search mode query
  const searchQueryResult = useInfiniteQuery({
    queryKey: ['curriculum-search', searchQuery, sortOption, hideCompleted],
    queryFn: ({ pageParam = 0 }) =>
      curriculumApi.searchThemes({
        query: searchQuery,
        sort: sortOption,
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
  const searchThemes = searchQueryResult.data?.pages.flatMap((page) => page.items) ?? [];
  const searchResultCount = searchQueryResult.data?.pages[0]?.count ?? 0;

  // Prevent layout shift when scrollbar appears/disappears
  useEffect(() => {
    document.documentElement.style.scrollbarGutter = 'stable';
    return () => {
      document.documentElement.style.scrollbarGutter = '';
    };
  }, []);

  return (
    <main className="flex flex-col">
      <section className="flex flex-col items-center justify-start px-4 pb-8">
        <h1 className="pb-6 text-center text-4xl font-semibold">Find your lesson</h1>
        <div className="flex w-full max-w-lg items-center gap-2">
          <SearchBar value={searchQuery} onChange={setSearchQuery} />
          <FilterButton
            sortOption={sortOption}
            hideCompleted={hideCompleted}
            setSortOption={setSortOption}
            setHideCompleted={setHideCompleted}
          />
        </div>

        {/* Active filter badges */}
        {(sortOption !== 'most_progress' || hideCompleted) && (
          <div className="flex min-h-11 flex-wrap justify-center gap-2 pt-4">
            {sortOption !== 'most_progress' && (
              <FilterBadge
                label={`Sort: ${THEME_SORT_OPTIONS.find((o) => o.value === sortOption)?.label}`}
                onClear={() => setSortOption('most_progress')}
              />
            )}
            {hideCompleted && <FilterBadge label="Hiding completed" onClear={() => setHideCompleted(false)} />}
          </div>
        )}
      </section>

      {isLoading && (
        <div className="w-full">
          <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
            {[...Array(pageSize)].map((_, i) => (
              <div key={i} className="bg-base-200 rounded-box overflow-hidden">
                <div className="skeleton h-40 w-full animate-pulse rounded-none" />
                <div className="flex flex-col gap-3 p-4">
                  <div className="skeleton h-5 w-3/4" />
                  <div className="skeleton h-3 w-full" />
                  <div className="skeleton h-3 w-2/3" />
                  <div className="flex justify-between pt-2">
                    <div className="skeleton h-4 w-20" />
                    <div className="skeleton h-5 w-12" />
                  </div>
                </div>
              </div>
            ))}
          </div>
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
        <section className="w-full">
          {searchResultCount === 0 ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="bg-base-200 mb-4 flex h-16 w-16 items-center justify-center rounded-full">
                <svg
                  className="text-base-content/40 h-8 w-8"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                  />
                </svg>
              </div>
              <h3 className="text-lg font-medium">No themes found</h3>
              <p className="text-base-content/60 mt-1">Try a different search term</p>
            </div>
          ) : (
            <>
              <p className="text-base-content/60 pb-6 text-sm">
                Found <span className="font-semibold">{searchResultCount}</span> theme
                {searchResultCount === 1 ? '' : 's'}
              </p>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
                {searchThemes.map((theme) => (
                  <ThemeCard key={theme.id} theme={theme} />
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {/* Browse Mode - Theme Cards Grid */}
      {!isSearchMode && !isLoading && !error && (
        <section className="w-full">
          <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
            {themes.map((theme) => (
              <ThemeCard key={theme.id} theme={theme} />
            ))}
          </div>
        </section>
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
