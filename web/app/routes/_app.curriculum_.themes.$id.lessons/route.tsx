import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';
import { curriculumApi } from '~/api/curriculum';
import { getCurrentUser } from '~/api/user';
import type { RouteHandle } from '~/components/AppShell';
import ErrorState from '~/components/ErrorState';
import { ApiError } from '~/lib/api';
import LessonCard, { accentColors } from './LessonCard';

export const handle: RouteHandle = {
  title: 'Lessons',
};

export default function Theme() {
  const { id } = useParams();

  const { data: me } = useQuery({
    queryKey: ['currentUser'],
    queryFn: getCurrentUser,
    retry: false,
  });

  const userLevel = me?.language_level ?? 'A0';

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

        <div className="text-base-content/50 mt-4 flex items-center gap-4 text-xs">
          <span>Difficulty:</span>
          <div className="flex items-center gap-1">
            <div className={`h-3 w-1 rounded-sm ${accentColors.easy}`} />
            <span>Easy</span>
          </div>
          <div className="flex items-center gap-1">
            <div className={`h-3 w-1 rounded-sm ${accentColors.current}`} />
            <span>Your level</span>
          </div>
          <div className="flex items-center gap-1">
            <div className={`h-3 w-1 rounded-sm ${accentColors.stretch}`} />
            <div className={`h-3 w-1 rounded-sm ${accentColors.challenging}`} />
            <div className={`h-3 w-1 rounded-sm ${accentColors.advanced}`} />
            <span>Above</span>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        {theme!.lessons.map((lesson) => (
          <LessonCard key={lesson.id} lesson={lesson} userLevel={userLevel} />
        ))}
      </section>

      {theme!.lessons.length === 0 && (
        <div className="text-base-content/50 py-12 text-center">No lessons available in this theme yet.</div>
      )}
    </div>
  );
}
