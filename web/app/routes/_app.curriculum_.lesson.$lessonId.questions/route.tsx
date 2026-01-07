import React, { useState } from 'react';
import { useParams , useNavigate} from 'react-router';
import { useQuery, useMutation } from '@tanstack/react-query';
import { questionApi } from '~/api/question';
import type { ApiQuestion, SubmitResponse } from '~/types/question';
import QuestionCard from './QuestionCard';

export default function LessonQuestionsPage() {
  const { lessonId } = useParams<{ lessonId: string }>();

  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [correctOptionId, setCorrectOptionId] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const { data: question, isLoading, error, refetch, isFetching } = useQuery<ApiQuestion, Error>({
    queryKey: ['questions', 'next', lessonId],
    queryFn: async () => questionApi.getNext(lessonId!),
    enabled: !!lessonId,
    retry: false,
  });

  // Submit mutation
  const mutation = useMutation<SubmitResponse, Error, number | null>({
    mutationFn: async (selectedId) => {
      if (!question) throw new Error('No question loaded');
      return questionApi.submitAnswer(question.id, selectedId);
    },
    onSuccess: (res) => {
      setIsCorrect(Boolean(res.is_correct));
      setCorrectOptionId(res.correct_option_id ?? null);
      setSubmitted(true);
      // keep feedback visible; user advances with Next
    },
  });

  const onSelect = (id: number) => {
    if (submitted || isSubmitting) return;
    setSelectedOptionId(id);
  };

  const onSubmit = () => {
    if (isSubmitting || question == null) return;
    setIsSubmitting(true);
    mutation.mutate(selectedOptionId, {
      onSettled: () => setIsSubmitting(false),
    });
  };

  const onNext = async () => {
    setIsSubmitting(true);
    try {
      const res = await refetch();
      if (res.data) {
        // refetch updated question; clear local UI (QuestionCard will get updated props)
        setSelectedOptionId(null);
        setSubmitted(false);
        setIsCorrect(null);
        setCorrectOptionId(null);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Loading / error / empty states same as before
  if (isLoading || isFetching) {
    return (
      <main className="bg-base-200 min-h-screen flex items-center justify-center p-8">
        <span className="loading loading-spinner loading-lg" />
      </main>
    );
  }

  if (error) {
    const status = (error as any)?.status;
    if (status === 404) {
      return (
        <main className="bg-base-200 min-h-screen flex items-start justify-center p-8">
          <div className="w-full max-w-2xl">
            <div className="card bg-base-100 shadow-md">
              <div className="card-body">
                <h2 className="text-xl font-semibold">Lesson complete</h2>
                <p className="text-base-content/70 mt-2">There are no more questions for this lesson.</p>

                <div className="mt-4">
                  <button
                    className="btn btn-primary"
                    onClick={() => navigate('/curriculum')}
                  >
                    Back to curriculum
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>
      );
    }

    return (
      <main className="bg-base-200 min-h-screen flex items-start justify-center p-8">
        <div className="w-full max-w-2xl">
          <div className="card bg-base-100 shadow-md">
            <div className="card-body">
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
      </main>
    );
  }

  if (!question) return null;

  return (
    <QuestionCard
      lessonId={lessonId!}
      question={question}
      selectedOptionId={selectedOptionId}
      submitted={submitted}
      isCorrect={isCorrect}
      correctOptionId={correctOptionId}
      isSubmitting={isSubmitting}
      onSelect={onSelect}
      onSubmit={onSubmit}
      onNext={onNext}
    />
  );
}