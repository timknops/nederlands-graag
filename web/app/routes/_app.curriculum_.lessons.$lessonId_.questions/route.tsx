import { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { questionApi } from '~/api/question';
import type { ApiLessonItem, LessonGrade, SubmitResponse, SpellingIssue } from '~/types/question';
import ExplanationCard from './ExplanationCard';
import PastExplanationsCard from './PastExplanationsCard';
import QuestionCard from './QuestionCard';

type MaybeHttpError = { status?: number };

export default function LessonQuestionsPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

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
  const [currentIndex, setCurrentIndex] = useState<number>(-1);

  /** Fetch next item */
  const {
    data: nextItem,
    isLoading,
    error,
    refetch,
    isFetching,
  } = useQuery<ApiLessonItem, Error>({
    queryKey: ['lesson-items', 'next', lessonId],
    queryFn: async () => questionApi.getNextItem(lessonId!),
    enabled: !!lessonId,
    retry: false,
  });

  /** Fetch ordered lesson items */
  const { data: items } = useQuery<ApiLessonItem[], Error>({
    queryKey: ['lesson-items', 'list', lessonId],
    queryFn: async () => questionApi.getItems(lessonId!),
    enabled: !!lessonId,
    retry: false,
  });

  /** Lesson complete = 404 on next item */
  const lessonComplete = Boolean(error && (error as unknown as MaybeHttpError).status === 404);

  const resolvedIndex = useMemo(() => {
    if (currentIndex >= 0) return currentIndex;
    if (!items || !nextItem) return -1;
    return items.findIndex((item) => item.id === nextItem.id && item.kind === nextItem.kind);
  }, [currentIndex, items, nextItem]);

  const currentItem = useMemo(() => {
    if (!items || resolvedIndex < 0) return nextItem ?? null;
    return items[resolvedIndex] ?? null;
  }, [items, resolvedIndex, nextItem]);

  const totalItems = items?.length ?? 0;
  const localComplete = totalItems > 0 && resolvedIndex >= totalItems;

  /** Fetch lesson grade after completion */
  const {
    data: grade,
    isLoading: gradeLoading,
    error: gradeError,
  } = useQuery<LessonGrade, Error>({
    queryKey: ['questions', 'grade', lessonId],
    queryFn: async () => questionApi.getGrade(lessonId!),
    enabled: !!lessonId && (lessonComplete || localComplete),
    retry: false,
  });

  const progressPercent = totalItems > 0 && resolvedIndex >= 0 ? Math.round((resolvedIndex / totalItems) * 100) : 0;

  const previousExplanations = useMemo(() => {
    if (!items || resolvedIndex <= 0) return [];
    return items.slice(0, resolvedIndex).filter((item) => item.kind === 'exp');
  }, [items, resolvedIndex]);

  /** Submit answer (MCQ or Writing) */
  const mutation = useMutation<SubmitResponse, Error>({
    mutationFn: async () => {
      if (!currentItem || currentItem.kind === 'exp') throw new Error('No question loaded');

      if (currentItem.kind === 'mcq') {
        return questionApi.submitAnswer(currentItem.id, {
          selected_option_id: selectedOptionId!,
        });
      }

      return questionApi.submitAnswer(currentItem.id, {
        written_answer: writtenAnswer,
      });
    },
    onSuccess: (res) => {
      setIsCorrect(res.is_correct ?? null);
      setCorrectOptionId(res.correct_option_id ?? null);
      setSpellingFeedback(res.spelling_feedback ?? []);
      setReferenceText(res.reference_text ?? null);
      setSubmitted(true);

      // Keep curriculum & progress in sync
      queryClient.invalidateQueries({ queryKey: ['curriculum-theme-lessons'] });
      queryClient.invalidateQueries({ queryKey: ['curriculum'] });
      queryClient.invalidateQueries({ queryKey: ['users', 'me'] });
    },
  });

  const isSubmitting = mutation.isPending || isFetching;

  const onSelect = (id: number) => {
    if (submitted || isSubmitting) return;
    setSelectedOptionId(id);
  };

  const onSubmit = () => {
    if (isSubmitting || currentItem == null || currentItem.kind === 'exp') return;
    if (currentItem.kind === 'mcq' && selectedOptionId == null) return;
    if (currentItem.kind === 'writing' && writtenAnswer.trim() === '') return;
    mutation.mutate();
  };

  const onNext = async () => {
    if (!items) return;
    setCurrentIndex((prev) => {
      if (prev >= 0) return Math.min(prev + 1, items.length);
      if (!currentItem) return 0;
      const idx = items.findIndex((item) => item.id === currentItem.id && item.kind === currentItem.kind);
      return Math.min((idx >= 0 ? idx : 0) + 1, items.length);
    });
    setSelectedOptionId(null);
    setWrittenAnswer('');
    setSubmitted(false);
    setIsCorrect(null);
    setCorrectOptionId(null);
    setSpellingFeedback([]);
    setReferenceText(null);

    if (currentIndex < 0) {
      await refetch();
    }
  };

  /** Retake mutation: clears attempts and resets progress on the backend */
  const retakeMutation = useMutation<{ detail: string }, Error, void>({
    mutationFn: async () => questionApi.retakeLesson(lessonId!),
    onSuccess: async () => {
      setCurrentIndex(-1);
      setSelectedOptionId(null);
      setWrittenAnswer('');
      setSubmitted(false);
      setIsCorrect(null);
      setCorrectOptionId(null);
      setSpellingFeedback([]);
      setReferenceText(null);

      // Keeps curriculum & progress in sync
      queryClient.invalidateQueries({ queryKey: ['curriculum-theme-lessons'] });
      queryClient.invalidateQueries({ queryKey: ['curriculum'] });
      queryClient.invalidateQueries({ queryKey: ['users', 'me'] });
      queryClient.invalidateQueries({ queryKey: ['lesson-items', 'list', lessonId] });
      queryClient.invalidateQueries({ queryKey: ['lesson-items', 'next', lessonId] });
      queryClient.invalidateQueries({ queryKey: ['questions', 'grade', lessonId] });

      // Refetch next item so the route shows the first question to answer
      try {
        await refetch();
      } catch {
        // ignore; refetch may throw if API returns unexpected result
      }
    },
  });

  /** Loading state */
  if (isLoading || isFetching) {
    return (
      <div className="bg-base-100 flex min-h-screen items-center justify-center p-8">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  /** Lesson complete screen */
  if (lessonComplete || localComplete) {
    const scoreClass =
      grade && grade.percent >= 80 ? 'text-success' : grade && grade.percent >= 50 ? 'text-warning' : 'text-error';
    return (
      <div className="bg-base-100 flex min-h-screen items-start justify-center p-8">
        <div className="w-full max-w-3xl">
          <div className="card bg-base-300 shadow-md">
            <div className="card-body p-8">
              <div className="mt-2 flex items-start justify-between gap-6">
                <div className="flex flex-col">
                  <h2 className="text-xl font-semibold">Lesson complete</h2>
                  <p className="text-base-content/70 mt-2">Well done — you have finished the questions!</p>
                </div>

                <div className="ml-4">
                  {gradeLoading ? (
                    <div className="flex items-center gap-2">
                      <span className="loading loading-spinner" />
                      <span className="text-base-content/70 text-sm">Loading grade…</span>
                    </div>
                  ) : grade ? (
                    <div className="text-right">
                      <div className={`text-4xl font-semibold ${scoreClass}`}>{grade.percent}%</div>
                      <div className="text-base-content/70 text-sm">
                        {grade.correct} out of {grade.total_questions} questions correct
                      </div>
                    </div>
                  ) : gradeError ? (
                    <div className="text-error text-sm">Failed to load grade</div>
                  ) : null}
                </div>
              </div>

              <div className="mt-6 flex gap-2">
                <button className="btn btn-primary" onClick={() => navigate('/curriculum')}>
                  Back to curriculum
                </button>

                <button
                  className="btn btn-outline"
                  onClick={() => retakeMutation.mutate()}
                  disabled={retakeMutation.isPending}
                >
                  {retakeMutation.isPending ? 'Starting retake…' : 'Retake lesson'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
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

  if (!currentItem) return null;

  /** Normal question screen */
  return (
    <div className="bg-base-100 flex min-h-screen items-start justify-center p-8">
      <div className="flex w-full max-w-6xl flex-col items-start justify-center gap-6 lg:flex-row">
        {currentItem.kind === 'exp' ? (
          <ExplanationCard item={currentItem} onNext={onNext} progressPercent={progressPercent} />
        ) : (
          <QuestionCard
            lessonId={lessonId!}
            question={currentItem}
            selectedOptionId={selectedOptionId}
            writtenAnswer={writtenAnswer}
            onWritingChange={setWrittenAnswer}
            submitted={submitted}
            isCorrect={isCorrect}
            correctOptionId={correctOptionId}
            spellingFeedback={spellingFeedback}
            referenceText={referenceText}
            isSubmitting={isSubmitting}
            progressPercent={progressPercent}
            onSelect={onSelect}
            onSubmit={onSubmit}
            onNext={onNext}
          />
        )}
        <PastExplanationsCard explanations={previousExplanations} />
      </div>
    </div>
  );
}
