from datetime import datetime
from typing import List, Optional

from ninja import Schema


class LearnerSummaryOut(Schema):
    id: int
    username: str
    first_name: str
    last_name: str
    email: str
    language_level: str
    permission_status: str


class LessonProgressOut(Schema):
    """A learner's progress on a specific lesson."""

    lesson_id: int
    lesson_title: str
    theme_title: str
    language_level: str
    progress: int
    completed: bool
    completed_at: Optional[datetime]
    has_feedback: bool


class AttemptFeedbackOut(Schema):
    """Existing teacher feedback on an attempt, if any."""

    feedback_text: str
    created_at: datetime
    updated_at: datetime


class AttemptReviewOut(Schema):
    """A single question attempt for teacher review."""

    attempt_id: int
    question_id: int
    question_text: str
    question_kind: str
    answer_display: str  # Generic: works for MCQ now, other types later
    correct_answer_display: str
    is_correct: bool
    answered_at: datetime
    feedback: Optional[AttemptFeedbackOut]


class LessonReviewOut(Schema):
    """Full lesson review with all question attempts."""

    lesson_id: int
    lesson_title: str
    learner_id: int
    learner_username: str
    progress: int
    completed: bool
    attempts: List[AttemptReviewOut]


class FeedbackIn(Schema):
    """Single feedback item for a question attempt."""

    attempt_id: int
    feedback_text: str


class FeedbackBatchIn(Schema):
    """Batch feedback submission for multiple attempts."""

    feedback_items: List[FeedbackIn]


class FeedbackOut(Schema):
    """Response for created/updated feedback."""

    attempt_id: int
    feedback_text: str
    created_at: datetime
    updated_at: datetime


class FeedbackBatchOut(Schema):
    """Response for batch feedback submission."""

    created_count: int
    updated_count: int
    feedback: List[FeedbackOut]
