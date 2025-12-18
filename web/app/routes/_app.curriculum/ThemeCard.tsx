import { Link } from 'react-router';
import type { Theme } from '~/types/curriculum';

export default function ThemeCard({ theme }: { theme: Theme }) {
  const remaining = theme.lessons_count - theme.completed_lessons_count;
  const allCompleted = remaining === 0 && theme.lessons_count > 0;
  const progress = theme.lessons_count > 0 ? (theme.completed_lessons_count / theme.lessons_count) * 100 : 0;

  return (
    <Link
      to={`/curriculum/themes/${theme.id}`}
      className="group ring-base-300 hover:ring-primary block overflow-hidden rounded-xl ring-1 transition-all duration-200 hover:-translate-y-1 hover:ring-2"
    >
      <div className="relative">
        <img src={`https://picsum.photos/seed/theme-${theme.id}/400/200`} alt="" className="h-36 w-full object-cover" />

        {/* Progress bar at bottom of image */}
        <div className="bg-base-300 absolute right-0 bottom-0 left-0 h-1">
          <div className="bg-primary h-full transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>

        {allCompleted && (
          <div className="absolute top-2 right-2">
            <div className="bg-success flex h-6 w-6 items-center justify-center rounded-full">
              <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
          </div>
        )}
      </div>

      <div className="bg-base-200 p-4">
        <h2 className="leading-tight font-semibold">{theme.title}</h2>
        <p className="text-base-content/50 mt-1 text-sm">
          {allCompleted
            ? `${theme.lessons_count} lessons completed`
            : theme.completed_lessons_count > 0
              ? `${remaining} of ${theme.lessons_count} lessons left`
              : `${theme.lessons_count} lessons`}
        </p>
      </div>
    </Link>
  );
}
