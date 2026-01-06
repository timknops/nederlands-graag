import { Link } from 'react-router';
import { LANGUAGE_LEVELS, type LanguageLevel, type LessonWithProgress } from '~/types/curriculum';

// Get difficulty level relative to user's level
function getDifficultyLevel(lessonLevel: LanguageLevel, userLevel: LanguageLevel) {
  const lessonIndex = LANGUAGE_LEVELS.indexOf(lessonLevel);
  const userIndex = LANGUAGE_LEVELS.indexOf(userLevel);
  const diff = lessonIndex - userIndex;

  if (diff < 0) return 'easy';
  if (diff === 0) return 'current';
  if (diff === 1) return 'stretch';
  if (diff === 2) return 'challenging';
  return 'advanced';
}

// Gradient accent colors - vertical strip on left
const accentColors = {
  easy: 'bg-base-300',
  current: 'bg-info',
  stretch: 'bg-warning',
  challenging: 'bg-error',
  advanced: 'bg-primary',
};

export { accentColors };

export default function LessonCard({ lesson, userLevel }: { lesson: LessonWithProgress; userLevel: LanguageLevel }) {
  const difficulty = getDifficultyLevel(lesson.language_level, userLevel);
  const accentColor = accentColors[difficulty];
  const lessonIndex = LANGUAGE_LEVELS.indexOf(lesson.language_level);
  const userIndex = LANGUAGE_LEVELS.indexOf(userLevel);
  const levelDiff = lessonIndex - userIndex;
  const isAboveUserLevel = levelDiff > 0;
  const isCurrentLevel = difficulty === 'current';

  return (
    <Link
      to={`/curriculum/lessons/${lesson.id}`}
      className={`card card-side bg-base-200 overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-lg ${isCurrentLevel ? 'ring-info/30 ring-2' : ''}`}
    >
      <div className={`w-1.5 shrink-0 ${accentColor}`} />

      <figure className="relative w-36 shrink-0 sm:w-44">
        <img
          src={`https://picsum.photos/seed/lesson-${lesson.id}/192/128`}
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

      {/* Content section */}
      <div className="flex flex-1 flex-col">
        <div className="card-body flex-1 justify-center p-4">
          <div className="flex items-center gap-1.5 text-xs">
            <span
              className={`badge badge-sm font-medium ${
                isCurrentLevel
                  ? 'badge-info'
                  : isAboveUserLevel
                    ? difficulty === 'stretch'
                      ? 'badge-warning'
                      : difficulty === 'challenging'
                        ? 'badge-error'
                        : 'badge-primary'
                    : 'badge-ghost'
              }`}
            >
              {lesson.language_level}
            </span>
            {isCurrentLevel && (
              <span className="badge badge-info badge-outline badge-sm gap-1 font-medium">
                <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                Recommended
              </span>
            )}
            {isAboveUserLevel && (
              <span className="text-base-content/50">
                +{levelDiff} {levelDiff === 1 ? 'level' : 'levels'}
              </span>
            )}
            {!isAboveUserLevel && !isCurrentLevel && <span className="text-base-content/50">Below your level</span>}
          </div>

          <h3 className="card-title text-base">{lesson.title}</h3>
          <p className="text-base-content/60 line-clamp-2 text-sm">{lesson.description}</p>

          <div className="card-actions items-center pt-1">
            <span className="text-base-content/50 text-xs">
              {lesson.completed ? (
                <span className="text-success">Completed</span>
              ) : lesson.progress > 0 ? (
                `${lesson.progress}% complete`
              ) : (
                'Not started'
              )}
            </span>
          </div>
        </div>

        <div className="bg-base-300 h-1.5">
          <div className="bg-success h-full transition-all" style={{ width: `${lesson.progress}%` }} />
        </div>
      </div>
    </Link>
  );
}
