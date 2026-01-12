import { Link, useParams } from 'react-router';
import { curriculumApi } from '~/api/curriculum';
import { useQuery } from '@tanstack/react-query';
import ErrorState from '~/components/ErrorState';

function LessonOverviewSkeleton() {
  return (
    <>
      <div className="mt-10 mr-auto ml-auto flex max-w-9/10 flex-col">
        <div className="flex flex-col p-2">
          <div className="">
            <div className="skeleton skeleton-text mb-2 text-3xl font-bold">Fetching Theme Title</div>
            <div className="flex">
              <div className="skeleton skeleton-text text-2xl font-semibold">Fetching Lesson Title</div>
              <div className="skeleton card-actions ml-auto items-center">
                <span className="skeleton skeleton-text badge badge-outline badge-sm">Language level: Fetching</span>
              </div>
            </div>
          </div>
          <div className="mt-4 flex min-h-100 flex-row">
            <div className="skeleton skeleton-text mr-[min(3rem)] whitespace-pre-wrap">
              Fetching Lesson Description...
            </div>
            <div className="skeleton mb-auto ml-auto h-80 w-4/10"></div>
          </div>
          <div className="btn btn-lg skeleton w-fit bg-gray-300 p-3 text-3xl font-semibold">
            <div className="skeleton skeleton-text">Loading</div>
          </div>
        </div>
      </div>
    </>
  );
}

export default function LessonOverview() {
  const { lesson_id } = useParams();
  const lessonId = Number(lesson_id);
  // useQuery wants to be called before anything is returned (including early conditional returns)
  //  so we check here and disable the query if it's incorrect
  const isValidLessonId = Number.isInteger(lessonId) && lessonId > 0;

  const {
    data: lesson,
    isLoading,
    error,
  } = useQuery({
    queryFn: () => curriculumApi.getLessonDetail(lessonId),
    queryKey: ['lesson', lessonId],
    enabled: isValidLessonId,
  });

  // Handle invalid lesson ID
  if (!isValidLessonId) {
    return (
      <ErrorState
        message="Invalid lesson ID. Please return to the curriculum."
        onRetry={() => {
          window.location.href = '/curriculum';
        }}
      />
    );
  }

  // to handle error
  if (error) {
    return error.message == 'API error: 404' ? (
      <ErrorState
        message="We could not find that lesson, perhaps it was moved? Please return to the curriculum using the button below, or fill in a different lesson ID"
        onRetry={() => {
          window.location.href = '/curriculum';
        }}
      />
    ) : (
      <ErrorState message="Could not get the lesson, please retry later" onRetry={() => window.location.reload()} />
    );
  }

  if (isLoading) {
    return <LessonOverviewSkeleton />;
  }

  if (lesson) {
    return (
      <>
        <div className="mt-10 mr-auto ml-auto flex max-w-9/10 flex-col">
          <div className="flex flex-col p-2">
            <div>
              <div className="mb-2 text-3xl font-bold">{lesson.theme.title}</div>
              <div className="flex">
                <div className="text-2xl font-semibold">{lesson.title}</div>
                <div className="card-actions ml-auto items-center">
                  <span className="badge badge-outline badge-sm">Language level: {lesson.language_level}</span>
                </div>
              </div>
            </div>
            <div className="mt-4 flex min-h-100 flex-row">
              <div className="mr-[min(3rem)] whitespace-pre-wrap">{lesson.description}</div>
              <img
                className="mb-auto ml-auto h-auto w-4/10"
                alt="the lesson"
                src={`https://picsum.photos/seed/${lesson.id}/1280/720`}
              />
            </div>
            <Link
              to={`/curriculum/lessons/${lesson.id}/questions`}
              className="btn btn-lg w-fit bg-gray-300 p-3 text-3xl font-semibold"
            >
              {lesson.progress <= 0 ? 'Start' : 'Continue'}
            </Link>
          </div>
        </div>
      </>
    );
  }
}
