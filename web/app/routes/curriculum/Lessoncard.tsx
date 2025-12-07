import type { Lesson } from 'types/curriculum';

export default function LessonCard({ lesson }: { lesson: Lesson }) {
  return (
    <div className="card bg-base-200 w-56 shrink-0 overflow-hidden">
      <figure>
        <img src={`https://picsum.photos/seed/${lesson.id}/224/128`} alt="" className="w-full h-32 object-cover" />
      </figure>
      <div className="h-2 w-full bg-base-300">
        <div className="h-full bg-success" style={{ width: `${lesson.progress}%` }} />
      </div>
      <div className="card-body p-4">
        <h3 className="card-title text-base">{lesson.title}</h3>
        <p className="text-sm text-base-content/60 line-clamp-2">{lesson.description}</p>
        <div className="card-actions items-center pt-2">
          <span className="badge badge-outline badge-sm">{lesson.language_level}</span>
          {lesson.completed && <span className="badge badge-success badge-sm">Complete</span>}
        </div>
      </div>
    </div>
  );
}
