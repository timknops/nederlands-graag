import { useLoaderData } from 'react-router';
import { curriculumApi } from '~/api/curriculum';
import type { Route } from './+types/route';
import type { ExerciseType, LessonDetail } from '~/types/curriculum';

// Typescript extra typing
const EXERCISE_TYPE_LABELS: Record<ExerciseType, string> = {
  multiple_choice: 'Multiple Choice',
  dialogue: 'Dialogue',
  listening: 'Listening',
  writing: 'Writing',
};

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

// --- Local components, won't be used in other places so leaving them here (only 2) ---
function TitleBar({ lessonTitle }: { lessonTitle: string }) {
  return (
    <div className="navbar bg-gray-200 shadow-sm">
      <div>Lesson {lessonTitle ? `"${lessonTitle}"` : ''}</div>
    </div>
  );
}

function ExerciseCard({ exercise }: { exercise: LessonDetail['exercises'][number] }) {
  const { id, title, exercise_type, progress } = exercise;

  return (
    <div className="flex flex-col mb-4 rounded-xl overflow-hidden" key={id}>
      <div className="bg-gray-200 pr-5 pl-5 pt-2 pb-2 flex items-center">
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="text-sm">{EXERCISE_TYPE_LABELS[exercise_type]}</p>
        </div>
        {/* TODO: Turn this into a <Link> */}
        <div className="ml-auto p-2 bg-gray-300 rounded-xl">{progress > 0 ? 'Continue' : 'Start'}</div>
      </div>
      <div className="bg-gray-300">
        <div
          className="bg-green-500 h-1.5"
          style={{
            width: progress <= 0 ? 0 : `${progress}%`,
          }}
        ></div>
      </div>
    </div>
  );
}

// --- Ultimate end view ---
export default function LessonOverview() {
  const data = useLoaderData<typeof loader>();

  return (
    <div>
      <TitleBar lessonTitle={data.title} />
      <div className="flex flex-col max-w-9/10 ml-auto mr-auto mt-10">
        <div className="flex flex-col p-2">
          <div>
            <div className="Theme mb-2 text-3xl font-bold">{data.theme.title}</div>
            <div className="Title text-2xl font-semibold">{data.title}</div>
          </div>
          <div className="flex flex-row min-h-100 mt-4">
            <div className="Description mr-[min(3rem)] whitespace-pre-wrap">{data.description}</div>
            <img
              className="max-w-100 h-auto mb-auto max-h-150 ml-auto"
              alt="the lesson"
              src="https://static.vecteezy.com/system/resources/thumbnails/007/343/251/small/school-building-in-flat-style-modern-school-college-building-illustration-vector.jpg"
            />
          </div>
        </div>
        <div className="pt-2 pb-2">
          <div>
            {/* If exercises exist, and there is at least 1 */}
            {data.exercises && data.exercises.length > 0 ? (
              <ul style={{ marginTop: '1rem' }}>
                {/* For each exercise send it to the ExerciseCard component to generate a card */}
                {data.exercises.map((exercise) => (
                  <ExerciseCard key={exercise.id} exercise={exercise} />
                ))}
              </ul>
            ) : (
              // If no exercises can be found, say there's no exercises available
              <p className="text-sm text-gray-500">No exercises available yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
