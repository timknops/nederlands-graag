import type { ApiLessonItem } from '~/types/question';

type ExplanationCardProps = {
  item: ApiLessonItem;
  onNext: () => void;
  progressPercent?: number;
};

export default function ExplanationCard({ item, onNext, progressPercent = 0 }: ExplanationCardProps) {
  const title = item.title?.trim() || 'Explanation';

  return (
    <div className="w-full max-w-3xl">
      <div className="card bg-base-200 shadow-md">
        <div className="card-body p-8">
          <section className="mt-2">
            <div className="mb-4">
              <progress
                className="progress progress-primary w-full"
                value={String(progressPercent)}
                max="100"
                aria-label={`Progress ${progressPercent}%`}
              />
            </div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <h3 className="text-xl font-semibold">{title}</h3>
            </div>
            <div className="prose pb-4">
              <p className="wrap-break-words text-lg font-medium whitespace-pre-wrap">{item.text}</p>
            </div>
            <button className="btn btn-primary" onClick={onNext}>
              Continue
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
