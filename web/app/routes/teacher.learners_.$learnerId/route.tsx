import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { teachingApi } from '~/api/teaching';
import ErrorState from '~/components/ErrorState';
import { TeacherBreadcrumbs } from '~/components/TeacherBreadcrumbs';

export default function TeacherLearnerDetail() {
  const { learnerId } = useParams();
  const learnerIdNum = Number(learnerId);

  const {
    data: lessons,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['teaching', 'learners', learnerIdNum, 'lessons'],
    queryFn: () => teachingApi.getLearnerLessons(learnerIdNum),
    enabled: !isNaN(learnerIdNum),
  });

  if (isLoading) {
    return (
      <main className="flex flex-col">
        <TeacherBreadcrumbs learnerId={learnerId} />
        <section className="flex flex-col items-center justify-start px-4 pt-4 pb-8">
          <h1 className="pb-6 text-center text-4xl font-semibold">Completed Lessons</h1>
        </section>
        <div className="flex justify-center py-12">
          <span className="loading loading-spinner loading-lg" />
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex flex-col">
        <TeacherBreadcrumbs learnerId={learnerId} />
        <section className="flex flex-col items-center justify-start px-4 pt-4 pb-8">
          <h1 className="pb-6 text-center text-4xl font-semibold">Completed Lessons</h1>
        </section>
        <ErrorState message={error.message} onRetry={refetch} />
      </main>
    );
  }

  if (!lessons || lessons.length === 0) {
    return (
      <main className="flex flex-col">
        <TeacherBreadcrumbs learnerId={learnerId} />
        <section className="flex flex-col items-center justify-start px-4 pt-4 pb-8">
          <h1 className="pb-6 text-center text-4xl font-semibold">Completed Lessons</h1>
        </section>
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
                d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25"
              />
            </svg>
          </div>
          <h3 className="text-lg font-medium">No completed lessons</h3>
          <p className="text-base-content/60 mt-1">This learner hasn't completed any lessons yet.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-col">
      <TeacherBreadcrumbs learnerId={learnerId} />
      <section className="flex flex-col items-center justify-start px-4 pt-4 pb-8">
        <h1 className="pb-2 text-center text-4xl font-semibold">Completed Lessons</h1>
        <p className="text-base-content/60">Review completed lessons and provide feedback on question attempts.</p>
      </section>

      <section className="w-full">
        <div className="overflow-x-auto">
          <table className="table-zebra table">
            <thead>
              <tr>
                <th>Lesson</th>
                <th>Theme</th>
                <th>Level</th>
                <th>Completed</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {lessons.map((lesson) => (
                <tr key={lesson.lesson_id} className="hover">
                  <td>
                    <div className="font-medium">{lesson.lesson_title}</div>
                  </td>
                  <td>
                    <span className="text-base-content/60">{lesson.theme_title}</span>
                  </td>
                  <td>
                    <span className="badge badge-outline">{lesson.language_level}</span>
                  </td>
                  <td>
                    {lesson.completed_at ? (
                      <span className="text-base-content/60">{new Date(lesson.completed_at).toLocaleDateString()}</span>
                    ) : (
                      <span className="text-base-content/40">—</span>
                    )}
                  </td>
                  <td>
                    <Link
                      to={`/teacher/learners/${learnerId}/lessons/${lesson.lesson_id}`}
                      className="btn btn-ghost btn-sm"
                    >
                      Review
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={2}
                        stroke="currentColor"
                        className="size-4"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                      </svg>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
