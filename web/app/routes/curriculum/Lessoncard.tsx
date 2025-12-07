import { Link } from 'react-router';
import type { Lesson } from '~/types/curriculum';

export default function LessonCard({ lesson }: { lesson: Lesson }) {
  return (
    <Link
      to={`/curriculum/lessons/${lesson.id}`}
      className="card bg-base-200 w-56 shrink-0 overflow-hidden relative transition-all duration-200 hover:-translate-y-1 hover:bg-base-300"
    >
      <figure className="relative overflow-hidden">
        <img
          src={`https://picsum.photos/seed/${lesson.id}/224/128`}
          alt=""
          className={`w-full h-32 object-cover transition-all duration-300 ${lesson.completed ? 'brightness-30' : ''}`}
        />
        {/* Centered checkmark overlay */}
        {lesson.completed && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-base-100 backdrop-blur-sm flex items-center justify-center shadow-lg">
              <svg
                className="w-7 h-7 text-success"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
          </div>
        )}
      </figure>
      <div className="h-2 w-full bg-base-300">
        <div className="h-full bg-success" style={{ width: `${lesson.progress}%` }} />
      </div>
      <div className="card-body p-4">
        <h3 className="card-title text-base">{lesson.title}</h3>
        <p className="text-sm text-base-content/60 line-clamp-2">{lesson.description}</p>
        <div className="card-actions items-center pt-2">
          <span className="badge badge-outline badge-sm">{lesson.language_level}</span>
        </div>
      </div>
    </Link>
  );
}
