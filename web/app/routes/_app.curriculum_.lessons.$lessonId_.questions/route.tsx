import { useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useQuery, useMutation } from '@tanstack/react-query';
import { questionApi } from '~/api/question';
import type { ApiQuestion, SubmitResponse } from '~/types/question';
import QuestionCard from './QuestionCard';

type MaybeHttpError = { status?: number };

export default function LessonQuestionsPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const navigate = useNavigate();

  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [correctOptionId, setCorrectOptionId] = useState<number | null>(null);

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

  const { data: allQuestions } = useQuery<ApiQuestion[], Error>({
    queryKey: ['questions', 'list', lessonId],
    queryFn: async () => questionApi.getList(lessonId!),
    enabled: !!lessonId,
    retry: false,
  });

  const totalQuestions = allQuestions?.length ?? 0;
  const currentIndex =
    totalQuestions > 0 && question
      ? Math.max(
          0,
          allQuestions!.findIndex((q) => q.id === question.id)
        )
      : -1;

  const progressPercent =
    totalQuestions > 0 && currentIndex >= 0 ? Math.round((currentIndex / totalQuestions) * 100) : 0;

  const mutation = useMutation<SubmitResponse, Error, number | null>({
    mutationFn: async (selectedId) => {
      if (!question) throw new Error('No question loaded');
      return questionApi.submitAnswer(question.id, selectedId);
    },
    onSuccess: (res) => {
      setIsCorrect(Boolean(res.is_correct));
      setCorrectOptionId(res.correct_option_id ?? null);
      setSubmitted(true);
    },
  });

  const mutationIsActive = ['loading', 'pending'].includes(String(mutation.status));
  const isSubmitting = mutationIsActive || isFetching;

  const onSelect = (id: number) => {
    if (submitted || isSubmitting) return;
    setSelectedOptionId(id);
  };

  const onSubmit = () => {
    if (isSubmitting || question == null) return;
    mutation.mutate(selectedOptionId);
  };

  const onNext = async () => {
    const res = await refetch();
    if (res.data) {
      setSelectedOptionId(null);
      setSubmitted(false);
      setIsCorrect(null);
      setCorrectOptionId(null);
    }
  };

  if (isLoading || isFetching) {
    return (
      <div className="bg-base-100 flex min-h-screen items-center justify-center p-8">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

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

  // Page wrapper only in the route (not in the card)
  return (
    <div className="bg-base-100 flex min-h-screen items-start justify-center p-8">
      <QuestionCard
        lessonId={lessonId!}
        question={question}
        selectedOptionId={selectedOptionId}
        submitted={submitted}
        isCorrect={isCorrect}
        correctOptionId={correctOptionId}
        isSubmitting={isSubmitting}
        progressPercent={progressPercent}
        onSelect={onSelect}
        onSubmit={onSubmit}
        onNext={onNext}
      />
    </div>
  );
}
