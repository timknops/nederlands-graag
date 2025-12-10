import { Link } from 'react-router';
import type { LessonSearchResult } from '~/types/curriculum';

export default function SearchResultCard({ lesson }: { lesson: LessonSearchResult }) {
  return (
    <Link
      to={`/curriculum/lessons/${lesson.id}`}
      className="card card-side bg-base-200 hover:bg-base-300 overflow-hidden transition-all duration-200 hover:-translate-y-1"
    >
      <figure className="relative w-40 shrink-0 sm:w-48">
        <img
          src={`https://picsum.photos/seed/${lesson.id}/192/128`}
          alt=""
          className={`h-full w-full object-cover transition-all duration-300 ${lesson.completed ? 'brightness-30' : ''}`}
        />

        {lesson.completed && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="bg-base-100 flex h-10 w-10 items-center justify-center rounded-full shadow-lg backdrop-blur-sm">
              <svg
                className="text-success h-5 w-5"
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

      <div className="flex flex-1 flex-col">
        <div className="card-body flex-1 justify-center p-4">
          <span className="text-base-content/50 text-xs tracking-wide uppercase">{lesson.theme.title}</span>
          <h3 className="card-title text-base">{lesson.title}</h3>
          <p className="text-base-content/60 line-clamp-2 text-sm">{lesson.description}</p>
          <div className="card-actions items-center pt-1">
            <span className="badge badge-outline badge-sm">{lesson.language_level}</span>
          </div>
        </div>
        {/* Progress bar at the bottom of the info section */}
        <div className="bg-base-300 h-1.5">
          <div className="bg-success h-full" style={{ width: `${lesson.progress}%` }} />
        </div>
      </div>
    </Link>
  );
}
