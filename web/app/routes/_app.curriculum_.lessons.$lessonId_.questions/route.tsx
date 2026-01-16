import { useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useQuery, useMutation } from '@tanstack/react-query';

import { questionApi } from '~/api/question';
import type { ApiQuestion, SubmitResponse, SpellingIssue } from '~/types/question';

import QuestionCard from './QuestionCard';

type MaybeHttpError = { status?: number };

export default function LessonQuestionsPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const navigate = useNavigate();

  // MCQ state
  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);

  // Writing state
  const [writtenAnswer, setWrittenAnswer] = useState('');

  // Shared state
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [correctOptionId, setCorrectOptionId] = useState<number | null>(null);
  const [spellingFeedback, setSpellingFeedback] = useState<SpellingIssue[]>([]);
  const [referenceText, setReferenceText] = useState<string | null>(null);

  const {
    data: question,
    isLoading,
    error,
    refetch,
    isFetching,
  } = useQuery<ApiQuestion, Error>({
    queryKey: ['questions', 'next', lessonId],
    queryFn: async () => questionApi.getNext(lessonId!),
    enabled: !!lessonId,
    retry: false,
  });

  const mutation = useMutation<SubmitResponse, Error>({
    mutationFn: async () => {
      if (!question) throw new Error('No question loaded');

      if (question.kind === 'mcq') {
        return questionApi.submitAnswer(question.id, {
          selected_option_id: selectedOptionId!,
        });
      }

      return questionApi.submitAnswer(question.id, {
        written_answer: writtenAnswer,
      });
    },
    onSuccess: (res) => {
      setIsCorrect(res.is_correct ?? null);
      setCorrectOptionId(res.correct_option_id ?? null);
      setSpellingFeedback(res.spelling_feedback ?? []);
      setReferenceText(res.reference_text ?? null);
      setSubmitted(true);
    },
  });

  const isSubmitting = mutation.isPending || isFetching;

  const onSelect = (id: number) => {
    if (submitted || isSubmitting) return;
    setSelectedOptionId(id);
  };

  const onSubmit = () => {
    if (isSubmitting || !question) return;
    mutation.mutate();
  };

  const onNext = async () => {
    const res = await refetch();
    if (res.data) {
      setSelectedOptionId(null);
      setWrittenAnswer('');
      setSubmitted(false);
      setIsCorrect(null);
      setCorrectOptionId(null);
      setSpellingFeedback([]);
      setReferenceText(null);
    }
  };

  /* ================= LOADING ================= */

  if (isLoading || isFetching) {
    return (
      <div className="bg-base-100 flex min-h-screen items-center justify-center p-8">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  /* ================= ERRORS ================= */

  if (error) {
    const status = (error as unknown as MaybeHttpError).status;

    if (status === 404) {
      return (
        <div className="bg-base-100 flex min-h-screen items-start justify-center p-8">
          <div className="w-full max-w-3xl">
            <div className="card bg-base-300 shadow-md">
              <div className="card-body p-8">
                <h2 className="text-xl font-semibold">Lesson complete</h2>
                <p className="text-base-content/70 mt-2">There are no more questions for this lesson.</p>

                <div className="mt-4">
                  <button className="btn btn-primary" onClick={() => navigate('/curriculum')}>
                    Back to curriculum
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="bg-base-100 flex min-h-screen items-center justify-center p-8">
        <div className="w-full max-w-3xl">
          <div className="card bg-base-200 shadow-md">
            <div className="card-body p-8">
              <h2 className="text-xl font-semibold">Failed to load question</h2>
              <p className="text-base-content/70 mt-2">{error instanceof Error ? error.message : 'Unknown error'}</p>
              <div className="mt-4">
                <button className="btn btn-sm" onClick={() => refetch()}>
                  Retry
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!question) return null;

  /* ================= PAGE ================= */

  return (
    <div className="bg-base-100 flex min-h-screen items-start justify-center p-8">
      <QuestionCard
        lessonId={lessonId!}
        question={question}
        selectedOptionId={selectedOptionId}
        writtenAnswer={writtenAnswer}
        onWritingChange={setWrittenAnswer}
        submitted={submitted}
        isCorrect={isCorrect}
        correctOptionId={correctOptionId}
        spellingFeedback={spellingFeedback}
        referenceText={referenceText}
        isSubmitting={isSubmitting}
        onSelect={onSelect}
        onSubmit={onSubmit}
        onNext={onNext}
      />
    </div>
  );
}
