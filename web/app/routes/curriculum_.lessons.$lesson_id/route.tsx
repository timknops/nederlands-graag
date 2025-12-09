// import { useEffect, useState } from 'react';

// Mock situation:
enum mockExerciseType {
  'Multiple-Choice',
  'Dialogue',
  'Listening',
  'Writing',
}

interface Exercise {
  exerciseId: number;
  exerciseTitle: string;
  exerciseType: mockExerciseType;
  exerciseProgress: number;
}

interface LessonData {
  lessonId: number;
  lessonTheme: string;
  lessonTitle: string;
  lessonDescription: string;
  lessonImage: string;
  lessonExercises: Exercise[];
}

interface MockData {
  data: LessonData;
}

const mockdata: MockData = {
  data: {
    lessonId: 1,
    lessonTheme: 'School',
    lessonTitle: 'In de klas',
    // lessonDescription: "In deze les gaan we oefenen met topics die u tegen kunt komen in de klas.",
    lessonDescription:
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit. In eget sodales nulla. Cras non faucibus leo. Praesent scelerisque turpis vel odio mattis, euismod lacinia felis suscipit. Maecenas sem eros, tempor in mi eget, tincidunt luctus ex. Aliquam vel turpis quis arcu dapibus hendrerit. Donec congue a velit at fringilla. Maecenas finibus velit ut bibendum scelerisque. Vestibulum velit urna, dignissim vel eleifend vel, pellentesque eu nibh. Donec et quam id tellus ultrices scelerisque. Aenean dignissim ut enim non tempor.\n\
Aliquam ac urna congue, elementum dui quis, pharetra nunc. Morbi quis feugiat augue. Phasellus sit amet metus ut massa congue vestibulum. Phasellus nec ullamcorper lacus. Vestibulum neque odio, faucibus a porttitor vel, rhoncus quis nisl. Nulla ac ullamcorper quam. Nullam interdum ante a mattis ullamcorper. Sed non quam ut dui bibendum finibus. Ut lacus magna, lacinia ut semper eget, accumsan convallis mi. Ut convallis tempus nulla ac elementum. Nulla efficitur velit est, ac venenatis purus eleifend sit amet. Aenean placerat imperdiet dui, eu mattis dui blandit eget. Duis leo sem, dictum at sem ut, mollis imperdiet erat.\n\
Fusce at nibh neque. Donec euismod lacinia diam a iaculis. Morbi tempor nulla in fermentum mollis. Aenean ut vestibulum est. Suspendisse volutpat rhoncus posuere. Praesent ultricies lectus ex, eget maximus urna lacinia vel. Aenean vulputate accumsan mi ut convallis. Nullam id odio euismod sem mattis scelerisque vitae et tortor.\n\
Nulla tristique leo eget venenatis semper. Nam diam velit, bibendum ut feugiat vitae, posuere et dolor. Vestibulum facilisis sagittis dolor. Vestibulum diam dolor, sodales a felis non, aliquet ullamcorper elit. Mauris mattis neque vel efficitur tristique. Nulla nulla purus, suscipit sit amet mollis eu, laoreet sit amet nisl. Mauris nec orci in felis porta pulvinar. Proin tempus finibus vestibulum. Mauris vestibulum rutrum augue, nec tincidunt odio pulvinar id. Donec fringilla est quis arcu pretium tincidunt.\n\
Ut at metus pharetra arcu maximus dignissim et non sem. Integer mattis nisl diam, sit amet imperdiet lacus lacinia ut. Proin vestibulum venenatis purus quis luctus. Nulla finibus vel nunc sit amet varius. Duis feugiat libero eget convallis egestas. Aenean ornare imperdiet nisi, quis aliquet nunc malesuada vitae. Interdum et malesuada fames ac ante ipsum primis in faucibus. Pellentesque laoreet consequat nibh et vestibulum. Vivamus a purus ac libero accumsan euismod nec eu enim. Praesent efficitur tristique felis, eget lacinia nisi ultricies ac. Maecenas tortor lacus, ultrices vitae pellentesque sed, ultrices sit amet ex. Ut diam neque, egestas sit amet ex vel, venenatis convallis tellus.',
    lessonImage: 'URL_TO_IMAGE',
    lessonExercises: [
      {
        exerciseId: 1,
        exerciseTitle: 'Asking Questions',
        exerciseType: mockExerciseType['Multiple-Choice'],
        exerciseProgress: 10,
      },
      {
        exerciseId: 2,
        exerciseTitle: 'Discussions',
        exerciseType: mockExerciseType.Dialogue,
        exerciseProgress: 0,
      },
      {
        exerciseId: 3,
        exerciseTitle: 'Conversations',
        exerciseType: mockExerciseType.Listening,
        exerciseProgress: 100,
      },
      {
        exerciseId: 4,
        exerciseTitle: 'Essays',
        exerciseType: mockExerciseType.Writing,
        exerciseProgress: 60,
      },
    ],
  },
};

let lessonId: number;
// For loading in Route params (I think??)
// Source: https://reactrouter.com/start/framework/routing#dynamic-segments
export async function loader({ params }: { params: { lesson_id: string } }) {
  lessonId = parseInt(params.lesson_id!); // `!` means it WILL be passed (allowed here since it's a part of the route)
  console.log(lessonId);
}

export function meta() {
  // Logic using lessonId...
  return [
    { title: `"${mockdata.data.lessonTitle}" overview` },
    { name: 'description', content: 'Overview of the exercises inside the selected lesson' },
  ];
}

// -- Compontents (TODO: MOVE TO SEPERATE DIR)
function TitleBar({ lessonTitle }: { lessonTitle: string }) {
  return (
    <div className="navbar bg-base-100 shadow-sm">
      <div>Lesson {lessonTitle ? `"${lessonTitle}"` : ''}</div>
    </div>
  );
}

// TODO: Make this look a little nicer (code wise)
function ExerciseCard({ exerciseId, exerciseTitle, exerciseType, exerciseProgress }: Exercise) {
  // To skip the id issue
  console.log(exerciseId);
  return (
    <div className="flex flex-col mb-4 rounded-xl overflow-hidden">
      <div className="bg-gray-200 pr-5 pl-5 pt-2 pb-2 flex items-center">
        <div>
          <h1 className="text-2xl">{exerciseTitle}</h1>
          <p className="text-sm">{mockExerciseType[exerciseType]}</p>
        </div>
        <div className="ml-auto p-2 bg-gray-300 rounded-xl">{exerciseProgress > 0 ? 'Continue' : 'ARROW'}</div>
      </div>
      <div className="bg-gray-300">
        <div
          className="bg-green-500 h-1.5"
          style={{
            width: exerciseProgress <= 0 ? 0 : exerciseProgress + '%',
          }}
        ></div>
        <div></div>
      </div>
      {/* <progress value={exerciseProgress} max="100" className="rounded-b-xl bg-gray-300  object-fill h-2.5"></progress> */}
    </div>
  );
}

// -- Final layout --

export default function LessonOverview() {
  const data = mockdata.data;
  return (
    <div>
      <TitleBar lessonTitle={data.lessonTitle} />
      <div className="flex flex-col max-w-9/10 ml-auto mr-auto mt-10">
        <div className="flex flex-col p-2">
          <div>
            <div className="Theme text-3xl">{data.lessonTheme}</div>
            <div className="Title text-2xl">{data.lessonTitle}</div>
          </div>
          <div className="flex flex-row min-h-100 mt-4">
            {/* <div className='Image'>SOME_IMAGE</div> */}
            <div className="Description mr-[min(3rem)] whitespace-pre-wrap">{data.lessonDescription}</div>
            <img
              className="max-w-100 h-auto mb-auto max-h-150 ml-auto"
              alt="the lesson"
              src="https://static.vecteezy.com/system/resources/thumbnails/007/343/251/small/school-building-in-flat-style-modern-school-college-building-illustration-vector.jpg"
            />
          </div>
        </div>
        <div className="pt-2 pb-2">
          <div>
            {data.lessonExercises && (
              <ul style={{ marginTop: '1rem' }}>
                {data.lessonExercises.map((exercise: Exercise) => (
                  <ExerciseCard
                    key={exercise.exerciseId}
                    exerciseId={exercise.exerciseId}
                    exerciseTitle={exercise.exerciseTitle}
                    exerciseType={exercise.exerciseType}
                    exerciseProgress={exercise.exerciseProgress}
                  />
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
