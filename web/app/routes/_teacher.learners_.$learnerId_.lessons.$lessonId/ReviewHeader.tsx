interface ReviewHeaderProps {
  lessonTitle: string;
  learnerUsername: string;
  correctCount: number;
  totalCount: number;
}

export function ReviewHeader({ lessonTitle, learnerUsername, correctCount, totalCount }: ReviewHeaderProps) {
  const percentage = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

  return (
    <section className="mt-2">
      <h1 className="mb-2 text-3xl font-bold">{lessonTitle}</h1>
      <p className="text-base-content/70 max-w-2xl">
        Reviewing answers from <span className="font-medium">@{learnerUsername}</span>
      </p>
      <div className="mt-4 flex items-center gap-3">
        <div className="bg-base-200 flex items-center gap-2 rounded-lg px-4 py-2">
          <span className="text-base-content/60 text-sm">Score</span>
          <span className="text-lg font-bold">
            {correctCount}
            <span className="text-base-content/40">/</span>
            {totalCount}
          </span>
          <span
            className={`badge badge-sm ${
              percentage >= 80 ? 'badge-success' : percentage >= 50 ? 'badge-warning' : 'badge-error'
            }`}
          >
            {percentage}%
          </span>
        </div>
      </div>
    </section>
  );
}
