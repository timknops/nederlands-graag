import { Link } from 'react-router';

interface TeacherBreadcrumbsProps {
  learnerId?: string;
  lessonId?: string;
  lessonTitle?: string;
}

export function TeacherBreadcrumbs({ learnerId, lessonId, lessonTitle }: TeacherBreadcrumbsProps) {
  return (
    <div className="breadcrumbs text-sm">
      <ul>
        <li>
          <Link to="/teacher/learners">Learners</Link>
        </li>
        {learnerId && (
          <li>
            {lessonId ? (
              <Link to={`/teacher/learners/${learnerId}`}>Learner #{learnerId}</Link>
            ) : (
              <>Learner #{learnerId}</>
            )}
          </li>
        )}
        {lessonId && <li>{lessonTitle ?? `Lesson #${lessonId}`}</li>}
      </ul>
    </div>
  );
}
