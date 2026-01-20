import { useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { questionApi } from '~/api/question';
import type { ApiQuestion, SubmitResponse, SpellingIssue, LessonGrade } from '~/types/question';

import QuestionCard from './QuestionCard';

type MaybeHttpError = { status?: number };

/**
 * LessonQuestionsPage
 *
 * Top-level route component for answering questions in a lesson.
 * Responsibilities:
 * - fetch the next unanswered question
 * - fetch all questions for progress calculation
 * - submit answers (MCQ / writing)
 * - show lesson-complete screen with grade + retake button
 *
 * Notes:
 * - All react-query calls are guarded by `enabled: !!lessonId` so
 *   the loader must supply a route param `lessonId`.
 * - Lesson completion is detected via a 404 response from the `next` API.
 */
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

  /** Fetch next question
   * - returns 404 when there are no unanswered questions,
   *   which we treat as "lesson complete".
   */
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

  /** Fetch all questions for the progress bar.
   *  Used to compute the percentage and the current index.
   */
  const { data: allQuestions } = useQuery<ApiQuestion[], Error>({
    queryKey: ['questions', 'list', lessonId],
    queryFn: async () => questionApi.getList(lessonId!),
    enabled: !!lessonId,
    retry: false,
  });

  /** Lesson complete detection:
   * The `next` API returns 404 when no unanswered questions remain.
   */
  const lessonComplete = Boolean(error && (error as unknown as MaybeHttpError).status === 404);

  /** Fetch lesson grade after completion */
  const {
    data: grade,
    isLoading: gradeLoading,
    error: gradeError,
  } = useQuery<LessonGrade, Error>({
    queryKey: ['questions', 'grade', lessonId],
    queryFn: async () => questionApi.getGrade(lessonId!),
    enabled: !!lessonId && lessonComplete,
    retry: false,
  });

  /** Progress calculation
   * - `totalQuestions`: number of active questions in the lesson
   * - `currentIndex`: position of the currently shown question within `allQuestions`
   * - `progressPercent`: percent to feed the progress bar
   */
  const totalQuestions = allQuestions?.length ?? 0;
  const currentIndex =
    question && allQuestions && allQuestions.length > 0
      ? Math.max(
          0,
          allQuestions.findIndex((q) => q.id === question.id)
        )
      : 0;

  const progressPercent = totalQuestions > 0 ? Math.round((currentIndex / totalQuestions) * 100) : 0;

  /** Submit answer (MCQ or Writing)
   * - uses QuestionType handlers via API wrapper
   * - on success: show feedback and update UI state
   * - also invalidate curriculum-related caches so lesson cards reflect progress
   */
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

      // Invalidate queries that show lesson progress so other views update correctly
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
    if (isSubmitting || !question) return;
    mutation.mutate();
  };

  const onNext = async () => {
    const res = await refetch();
    if (res.data) {
      // Reset local UI state for the next question
      setSelectedOptionId(null);
      setWrittenAnswer('');
      setSubmitted(false);
      setIsCorrect(null);
      setCorrectOptionId(null);
      setSpellingFeedback([]);
      setReferenceText(null);
    }
  };

  /** Retake mutation: clears attempts and resets progress on the backend */
  const retakeMutation = useMutation<{ detail: string }, Error, void>({
    mutationFn: async () => questionApi.retakeLesson(lessonId!),
    onSuccess: async () => {
      // Invalidate curriculum-related caches so lesson cards reflect progress
      queryClient.invalidateQueries({ queryKey: ['curriculum-theme-lessons'] });
      queryClient.invalidateQueries({ queryKey: ['curriculum'] });
      queryClient.invalidateQueries({ queryKey: ['users', 'me'] });

      // Refetch next question so the route shows the first question to answer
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
  if (lessonComplete) {
    const scoreClass =
      grade && grade.percent >= 80 ? 'text-success' : grade && grade.percent >= 50 ? 'text-warning' : 'text-error';

    return (
      <div className="bg-base-100 flex min-h-screen items-start justify-center p-8">
        <div className="w-full max-w-3xl">
          <div className="card bg-base-300 shadow-md">
            <div className="card-body p-8">
              <div className="flex items-start justify-between gap-6">
                <div>
                  <h2 className="text-xl font-semibold">Lesson complete</h2>
                  <p className="text-base-content/70 mt-2">Well done — you have finished the questions!</p>
                </div>

                <div className="text-right">
                  {gradeLoading ? (
                    <span className="loading loading-spinner" />
                  ) : grade ? (
                    <>
                      <div className={`text-4xl font-semibold ${scoreClass}`}>{grade.percent}%</div>
                      <div className="text-base-content/70 text-sm">
                        {grade.correct} out of {grade.total_questions} correct
                      </div>
                    </>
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

  if (!question) return null;

  /** Normal question screen */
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
        progressPercent={progressPercent}
        onSelect={onSelect}
        onSubmit={onSubmit}
        onNext={onNext}
      />
    </div>
  );
}
