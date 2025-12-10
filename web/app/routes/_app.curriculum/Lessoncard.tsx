import { Link } from 'react-router';
import type { Lesson } from '~/types/curriculum';

export default function LessonCard({ lesson }: { lesson: Lesson }) {
  return (
    <Link
      to={`/curriculum/lessons/${lesson.id}`}
      className="card bg-base-200 hover:bg-base-300 relative w-56 shrink-0 overflow-hidden transition-all duration-200 hover:-translate-y-1"
    >
      <figure className="relative overflow-hidden">
        <img
          src={`https://picsum.photos/seed/${lesson.id}/224/128`}
          alt=""
          className={`h-32 w-full object-cover transition-all duration-300 ${lesson.completed ? 'brightness-30' : ''}`}
        />

        {lesson.completed && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="bg-base-100 flex h-12 w-12 items-center justify-center rounded-full shadow-lg backdrop-blur-sm">
              <svg
                className="text-success h-7 w-7"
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
      <div className="bg-base-300 h-2 w-full">
        <div className="bg-success h-full" style={{ width: `${lesson.progress}%` }} />
      </div>
      <div className="card-body p-4">
        <h3 className="card-title text-base">{lesson.title}</h3>
        <p className="text-base-content/60 line-clamp-2 text-sm">{lesson.description}</p>
        <div className="card-actions items-center pt-2">
          <span className="badge badge-outline badge-sm">{lesson.language_level}</span>
        </div>
      </div>
    </Link>
  );
}
