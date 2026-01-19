import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useParams } from 'react-router';
import { teachingApi } from '~/api/teaching';
import ErrorState from '~/components/ErrorState';
import { TeacherBreadcrumbs } from '~/components/TeacherBreadcrumbs';
import type { AttemptReview, FeedbackItem } from '~/types/teaching';
import { QuestionCard } from './QuestionCard';
import { ReviewHeader } from './ReviewHeader';
import { FeedbackAlerts } from './FeedbackAlerts';

export default function TeacherLessonReview() {
  const { learnerId, lessonId } = useParams();
  const learnerIdNum = Number(learnerId);
  const lessonIdNum = Number(lessonId);

  const queryClient = useQueryClient();

  const {
    data: review,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['teaching', 'learners', learnerIdNum, 'lessons', lessonIdNum],
    queryFn: () => teachingApi.getLessonReview(learnerIdNum, lessonIdNum),
    enabled: !isNaN(learnerIdNum) && !isNaN(lessonIdNum),
  });

  const [feedbackEdits, setFeedbackEdits] = useState<Record<number, string>>({});

  const getFeedbackValue = (attempt: AttemptReview) => {
    if (feedbackEdits[attempt.attempt_id] !== undefined) {
      return feedbackEdits[attempt.attempt_id];
    }
    return attempt.feedback?.feedback_text ?? '';
  };

  const handleFeedbackChange = (attemptId: number, value: string) => {
    setFeedbackEdits((prev) => ({ ...prev, [attemptId]: value }));
  };

  const mutation = useMutation({
    mutationFn: (items: FeedbackItem[]) =>
      teachingApi.submitFeedback(learnerIdNum, lessonIdNum, {
        feedback_items: items,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['teaching', 'learners', learnerIdNum, 'lessons', lessonIdNum],
      });
      setFeedbackEdits({});
    },
  });

  const handleSaveAll = () => {
    if (!review) return;

    const items: FeedbackItem[] = review.attempts
      .map((attempt) => ({
        attempt_id: attempt.attempt_id,
        feedback_text: getFeedbackValue(attempt),
      }))
      .filter((item) => item.feedback_text.trim() !== '');

    if (items.length === 0) {
      return;
    }

    mutation.mutate(items);
  };

  const hasChanges =
    review &&
    review.attempts.some((attempt) => {
      const current = getFeedbackValue(attempt);
      const original = attempt.feedback?.feedback_text ?? '';
      return current !== original;
    });

  if (isLoading) {
    return (
      <main className="flex flex-col">
        <TeacherBreadcrumbs learnerId={learnerId} lessonId={lessonId} />
        <div className="flex justify-center py-12">
          <span className="loading loading-spinner loading-lg" />
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex flex-col">
        <TeacherBreadcrumbs learnerId={learnerId} lessonId={lessonId} />
        <ErrorState message={error.message} onRetry={refetch} />
      </main>
    );
  }

  if (!review) {
    return null;
  }

  const correctCount = review.attempts.filter((a) => a.is_correct).length;
  const totalCount = review.attempts.length;

  return (
    <main className="flex flex-col">
      <TeacherBreadcrumbs learnerId={learnerId} lessonId={lessonId} lessonTitle={review.lesson_title} />

      <ReviewHeader
        lessonTitle={review.lesson_title}
        learnerUsername={review.learner_username}
        correctCount={correctCount}
        totalCount={totalCount}
      />

      <FeedbackAlerts isSuccess={mutation.isSuccess} isError={mutation.isError} />

      <section className="w-full space-y-4 pt-6">
        {review.attempts.map((attempt, index) => (
          <QuestionCard
            key={attempt.attempt_id}
            attempt={attempt}
            index={index + 1}
            feedbackValue={getFeedbackValue(attempt)}
            onFeedbackChange={(value) => handleFeedbackChange(attempt.attempt_id, value)}
          />
        ))}
      </section>

      <div className="sticky bottom-4 flex justify-end pt-4">
        <button
          className="btn btn-primary shadow-lg"
          onClick={handleSaveAll}
          disabled={mutation.isPending || !hasChanges}
        >
          {mutation.isPending && <span className="loading loading-spinner loading-sm" />}
          Save All Feedback
        </button>
      </div>
    </main>
  );
}
