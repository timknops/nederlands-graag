interface ReviewHeaderProps {
  lessonTitle: string;
  learnerUsername: string;
  correctCount: number;
  totalCount: number;
}

export function ReviewHeader({ lessonTitle, learnerUsername, correctCount, totalCount }: ReviewHeaderProps) {
  const percentage = Math.round((correctCount / totalCount) * 100);

  return (
    <section className="flex flex-col items-center justify-start px-4 pt-4 pb-4">
      <h1 className="pb-2 text-center text-4xl font-semibold">{lessonTitle}</h1>
      <p className="text-base-content/60">
        Review for <span className="font-medium">{learnerUsername}</span>
      </p>
      <div className="stats mt-4 shadow">
        <div className="stat">
          <div className="stat-title">Score</div>
          <div className="stat-value text-lg">
            {correctCount}/{totalCount}
          </div>
          <div className="stat-desc">{percentage}% correct</div>
        </div>
      </div>
    </section>
  );
}
