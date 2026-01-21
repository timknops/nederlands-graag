import type { ApiLessonItem } from '~/types/question';

type PastExplanationsCardProps = {
  explanations: ApiLessonItem[];
};

export default function PastExplanationsCard({ explanations }: PastExplanationsCardProps) {
  return (
    <aside className="w-full max-w-sm">
      <div className="card bg-base-100 shadow-md">
        <div className="card-body p-5">
          <h4 className="text-base-content/70 text-sm font-semibold tracking-wide uppercase">Past explanations</h4>
          {explanations.length === 0 ? (
            <p className="text-base-content/60 text-sm">No earlier explanations yet.</p>
          ) : (
            <div className="mt-3 flex flex-col gap-2">
              {explanations.map((exp) => {
                const expTitle = exp.title?.trim() || `Explanation ${exp.order}`;
                return (
                  <details key={`${exp.kind}-${exp.id}`} className="collapse-arrow bg-base-200 collapse">
                    <summary className="collapse-title text-sm font-medium">{expTitle}</summary>
                    <div className="collapse-content text-sm whitespace-pre-wrap">{exp.text}</div>
                  </details>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
