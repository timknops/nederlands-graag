import { Link } from 'react-router';

interface TeacherBreadcrumbsProps {
  learnerId?: string;
  lessonId?: string;
  lessonTitle?: string;
}

export function TeacherBreadcrumbs({ learnerId, lessonId, lessonTitle }: TeacherBreadcrumbsProps) {
  return (
    <div className="breadcrumbs pt-0 text-sm">
      <ul>
        <li>
          <Link to="/learners">Learners</Link>
        </li>
        {learnerId && (
          <li>
            {lessonId ? <Link to={`/learners/${learnerId}`}>Learner #{learnerId}</Link> : <>Learner #{learnerId}</>}
          </li>
        )}
        {lessonId && <li>{lessonTitle ?? `Lesson #${lessonId}`}</li>}
      </ul>
    </div>
  );
}
