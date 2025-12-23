import { useLoaderData, Link } from 'react-router';
import { curriculumApi } from '~/api/curriculum';
import type { Route } from './+types/route';

type LessonLoaderArgs = Route.LoaderArgs & {
  params: { lesson_id?: string };
};

// Called when the page is loaded, contains the API call
export async function loader({ params }: LessonLoaderArgs) {
  const lessonId = Number(params.lesson_id);

  if (!Number.isInteger(lessonId) || lessonId <= 0) {
    throw new Response('Invalid lesson id', { status: 400 });
  }

  return curriculumApi.getLessonDetail(lessonId);
}

// Set some headers of the website
export function meta({ data }: Route.MetaArgs) {
  const title = data ? `${data.title} overview` : 'Lesson overview';
  return [{ title }, { name: 'description', content: 'Overview of the exercises inside the selected lesson' }];
}

// --- Ultimate end view ---
export default function LessonOverview() {
  const lesson = useLoaderData<typeof loader>();

  return (
    <div>
      <div className="mt-10 mr-auto ml-auto flex max-w-9/10 flex-col">
        <div className="flex flex-col p-2">
          <div>
            <div className="Theme mb-2 text-3xl font-bold">{lesson.theme.title}</div>
            <div className="Title text-2xl font-semibold">{lesson.title}</div>
          </div>
          <div className="mt-4 flex min-h-100 flex-row">
            <div className="Description mr-[min(3rem)] whitespace-pre-wrap">{lesson.description}</div>
            <img
              className="mb-auto ml-auto h-auto w-4/10"
              alt="the lesson"
              src={`https://picsum.photos/seed/${lesson.id}/1280/720`}
            />
          </div>
          <Link
            to={`/curriculum/lessons/${lesson.id}/exercises`}
            className="btn btn-lg w-fit bg-gray-300 p-3 text-3xl font-semibold"
          >
            {lesson.progress <= 0 ? 'Start' : 'Continue'}
          </Link>
        </div>
      </div>
    </div>
  );
}
