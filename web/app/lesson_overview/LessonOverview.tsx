// import { useEffect, useState } from 'react';
import type { Route } from '../+types/root';

// Mock situation:
enum mockExerciseType {
    "Multiple-Choice",
    "Dialogue",
    "Listening",
    "Writing"
}

interface Exercise {
    exerciseId: number;
    exerciseTitle: string;
    exerciseType: string;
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
    "data": {
        lessonId: 1,
        lessonTheme: "School",
        lessonTitle: "In de klas",
        lessonDescription: "In deze les gaan we oefenen met topics die u tegen kunt komen in de klas.",
        lessonImage: "URL_TO_IMAGE",
        lessonExercises: [
            {
                exerciseId: 1,
                exerciseTitle: "Asking Questions",
                exerciseType: "Multiple-Choice",
                exerciseProgress: 10
            },
            {
                exerciseId: 2,
                exerciseTitle: "Discussions",
                exerciseType: "Dialogue",
                exerciseProgress: 0
            },
            {
                exerciseId: 3,
                exerciseTitle: "Conversations",
                exerciseType: "Listening",
                exerciseProgress: 100
            },
            {
                exerciseId: 4,
                exerciseTitle: "Essays",
                exerciseType: "Writing",
                exerciseProgress: 60
            },
        ]
    }
}


let lessonId: number
// For loading in Route params (I think??)
// Source: https://reactrouter.com/start/framework/routing#dynamic-segments
export async function loader({ params }: Route.LoaderArgs) {
    lessonId = parseInt(params.lesson_id!) // `!` means it WILL be passed (allowed here since it's a part of the route)
    console.log(lessonId)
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
    return <div className="navbar bg-base-100 shadow-sm">
        <div>Lesson {lessonTitle ? `"${lessonTitle}"` : ""}</div>
    </div>
}

type ExerciseCardInfo = {
    id: number,
    exerciseTitle: string
    exerciseType: mockExerciseType
    exerciseProgress: string
}

function ExerciseCard({ id, exerciseTitle, exerciseType, exerciseProgress }: ExerciseCardInfo) {
    // To skip the id issue
    console.log(id)
    return <div>
        <h2>{exerciseTitle}</h2>
        <p>{exerciseType}</p>
        <div className='progressBar'>
            <progress value={exerciseProgress} max="100"></progress>
        </div>
    </div>
}

// -- Final layout --

export default function LessonOverview() {
    const data = mockdata.data
    return <div>
        <TitleBar lessonTitle={data.lessonTitle} />
        <div className='flex flex-col max-w-9/10 ml-auto mr-auto mt-10'>
            <div className='flex flex-row p-2 border border-amber-50'>
                <div>
                    <div className='Theme'>{data.lessonTheme}</div>
                    <div className='Title'>{data.lessonTitle}</div>
                    <div className='Description'>{data.lessonDescription}</div>
                </div>
                <div className='ml-auto'>
                    {/* <div className='Image'>SOME_IMAGE</div> */}
                    <img alt='the lesson' src='https://static.vecteezy.com/system/resources/thumbnails/007/343/251/small/school-building-in-flat-style-modern-school-college-building-illustration-vector.jpg'></img>
                </div>
            </div>
            <div className='p-2 border border-amber-50'>
                <div>These are your exercises:</div>
                <div>
                    {data.lessonExercises && (
                        <ul style={{ marginTop: '2rem' }}>
                            {data.lessonExercises.map((exercise: ExerciseCardInfo) => (
                                <ExerciseCard
                                    key={exercise.exerciseId}
                                    id={exercise.id}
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
}
