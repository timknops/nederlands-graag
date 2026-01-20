import { Link } from 'react-router';
import type { Theme } from '~/types/curriculum';

export default function ThemeCard({ theme }: { theme: Theme }) {
  const remaining = theme.lessons_count - theme.completed_lessons_count;
  const allCompleted = remaining === 0 && theme.lessons_count > 0;
  const progress = theme.lessons_count > 0 ? (theme.completed_lessons_count / theme.lessons_count) * 100 : 0;

  return (
    <Link
      to={`/curriculum/themes/${theme.id}/lessons`}
      className="group ring-base-300 hover:ring-primary block overflow-hidden rounded-xl ring-2 transition-all duration-200 hover:-translate-y-1 hover:ring-2"
    >
      <div className="relative">
        <img
          src={`https://picsum.photos/seed/theme-${theme.id}/400/200`}
          alt=""
          className={`h-36 w-full object-cover transition-all ${allCompleted ? 'brightness-30' : ''}`}
        />

        {/* Progress bar at bottom of image, need to be custom instead of daisyui progress bar, because we need to make the corners square */}
        <div className="bg-base-300 absolute right-0 bottom-0 left-0 h-1 border-0">
          <div className="bg-primary h-full" style={{ width: `${progress}%` }} />
        </div>

        {allCompleted && (
          <div className="absolute top-2 right-2">
            <div className="bg-success flex h-8 w-8 items-center justify-center rounded-full">
              <svg
                className="text-success-content h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={3}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
          </div>
        )}
      </div>

      <div className="bg-base-200 p-4">
        <h2 className="leading-tight font-semibold">{theme.title}</h2>
        <p className="text-base-content/50 mt-1 text-sm">
          {allCompleted ? (
            <span>
              <span className="text-success">All lessons completed</span>
            </span>
          ) : theme.completed_lessons_count > 0 ? (
            `${remaining} of ${theme.lessons_count} lessons left`
          ) : (
            `${theme.lessons_count} lessons`
          )}
        </p>
      </div>
    </Link>
  );
}
