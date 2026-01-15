import type { ApiQuestion } from '~/types/question';

export default function ExplanationCard({ question, onNext }: { question: ApiQuestion; onNext: () => void }) {
  console.log(question.text);
  return (
    <div className="w-full max-w-3xl">
      <div className="card bg-base-200 shadow-md">
        <div className="card-body p-8">
          <section className="mt-4">
            <div className="prose pb-4">
              <p className="wrap-break-words text-lg font-medium whitespace-pre-wrap">{question.text}</p>
            </div>
            <button className="btn btn-primary" onClick={onNext}>
              Continue to questions
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
