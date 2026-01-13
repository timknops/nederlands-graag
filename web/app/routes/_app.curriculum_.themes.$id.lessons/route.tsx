import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { curriculumApi } from '~/api/curriculum';
import { currentUserQueryOptions } from '~/api/user';
import type { RouteHandle } from '~/components/AppShell';
import ErrorState from '~/components/ErrorState';
import { ApiError } from '~/lib/api';
import { LANGUAGE_LEVELS, type LanguageLevel, type LessonWithProgress } from '~/types/curriculum';
import DifficultyFilterBar, { DEFAULT_DIFFICULTY_FILTER, type DifficultyFilter } from './DifficultyFilter';

const DIFFICULTY_FILTER_PREDICATES: Record<DifficultyFilter, (diff: number) => boolean> = {
  all: () => true,
  recommended: (diff) => diff === 0,
  comfort: (diff) => diff < 0,
  stretch: (diff) => diff === 1,
  challenge: (diff) => diff >= 2,
};
import LessonCard from './LessonCard';

export const handle: RouteHandle = {
  title: 'Lessons',
};

export default function Theme() {
  const { id } = useParams();

  const { data: me } = useQuery(currentUserQueryOptions);

  const userLevel = me?.language_level ?? LANGUAGE_LEVELS[0];
  const [difficultyFilter, setDifficultyFilter] = useState(DEFAULT_DIFFICULTY_FILTER);
  const [hideCompleted, setHideCompleted] = useState(false);

  const {
    data: theme,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['curriculum-theme-lessons', id],
    queryFn: () => curriculumApi.getLessonsInTheme(id!),
    staleTime: 1000 * 60 * 5,
    retry: (failureCount, error) => {
      if (error instanceof ApiError && error.status === 404) return false;
      return failureCount < 3;
    },
  });

  const lessons = theme?.lessons;

  const filteredLessons = useMemo(() => {
    if (!lessons) return [];

    const getLevelDiff = (lesson: LessonWithProgress) => {
      const lessonIndex = LANGUAGE_LEVELS.indexOf(lesson.language_level);
      const userIndex = LANGUAGE_LEVELS.indexOf(userLevel as LanguageLevel);
      return lessonIndex - userIndex;
    };

    return lessons.filter((lesson) => {
      if (hideCompleted && lesson.completed) return false;
      return DIFFICULTY_FILTER_PREDICATES[difficultyFilter](getLevelDiff(lesson));
    });
  }, [lessons, userLevel, difficultyFilter, hideCompleted]);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-8 p-4 md:p-8">
        <div className="flex flex-col gap-4">
          <div className="skeleton h-8 w-64" />
          <div className="skeleton h-4 w-96" />
        </div>
        <div className="flex flex-col gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton h-32 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    if (error instanceof ApiError && error.status === 404) {
      return <ErrorState title="Theme not found" message="This theme doesn't exist or may have been removed." />;
    }
    return <ErrorState title="Error loading theme" message="We couldn't load this theme. Please try again." />;
  }

  return (
    <div className="flex flex-col gap-8">
      <section>
        <h1 className="mb-2 text-3xl font-bold">{theme!.title}</h1>
        <p className="text-base-content/70 max-w-2xl">{theme!.description}</p>
      </section>

      <section className="flex flex-col gap-4">
        <DifficultyFilterBar
          value={difficultyFilter}
          onChange={setDifficultyFilter}
          hideCompleted={hideCompleted}
          onHideCompletedChange={setHideCompleted}
        />

        {filteredLessons.map((lesson) => (
          <LessonCard key={lesson.id} lesson={lesson} userLevel={userLevel} />
        ))}

        {filteredLessons.length === 0 && theme!.lessons.length > 0 && (
          <div className="text-base-content/50 py-12 text-center">
            No lessons match your filters.{' '}
            <button
              type="button"
              className="link link-primary"
              onClick={() => {
                setDifficultyFilter(DEFAULT_DIFFICULTY_FILTER);
                setHideCompleted(false);
              }}
            >
              Reset filters
            </button>
          </div>
        )}
      </section>

      {theme!.lessons.length === 0 && (
        <div className="text-base-content/50 py-12 text-center">No lessons available in this theme yet.</div>
      )}
    </div>
  );
}
