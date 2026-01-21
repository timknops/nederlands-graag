from __future__ import annotations

import os
import random
from datetime import timedelta
from typing import List

from allauth.socialaccount.models import SocialApp
from curriculum.models import (
    LanguageLevel,
    Lesson,
    LessonProgress,
    LessonProgressSnapshot,
    Theme,
)
from django.contrib.sites.models import Site
from django.core.management.base import BaseCommand
from django.db.models import Max
from django.utils import timezone
from faker import Faker
from questions.models import (
    AnswerOption,
    Explanation,
    Question,
    UserQuestionAttempt,
    WritingPrompt,
)
from teaching.models import PermissionStatus, Teacher, TeacherPermission
from users.factories import AdminFactory, LearnerFactory, PermissionFactory
from users.models import Learner, User

fake = Faker()

NUM_THEMES = 50
NUM_UNPUBLISHED_THEMES = 4
LESSONS_PER_THEME_MIN = 5
LESSONS_PER_THEME_MAX = 30
UNPUBLISHED_LESSONS_PER_THEME = 2
NUM_LEARNERS = 3
NUM_TEACHERS = 2
QUESTIONS_PER_PUBLISHED_LESSON = 3

fake = Faker()

THEME_TITLES = [
    "Dutch Basics",
    "Everyday Conversations",
    "Travel Essentials",
    "Food & Dining",
    "Workplace Dutch",
    "Culture & Customs",
    "Shopping & Services",
    "Social Interactions",
    "Health & Wellness",
    "Leisure Activities",
    "Dutch for Kids",
    "Business Dutch",
    "Dutch for Travelers",
    "Everyday Life Vocabulary",
    "Grammar Deep Dive",
    "Idioms & Expressions",
    "Listening Practice",
    "Dutch News & Media",
    "Pronunciation Workshop",
    "Exam Preparation",
    "Festivals & Traditions",
    "Storytelling in Dutch",
]


class Command(BaseCommand):
    help = "Seed the database with sample data"

    def add_arguments(self, parser) -> None:
        parser.add_argument(
            "--clear",
            action="store_true",
            help="Clear existing data before seeding",
        )

    def handle(self, *args, **options) -> None:
        if options["clear"]:
            self._clear_data()

        self._setup_sites_and_oauth()

        self._create_superuser()
        themes = self._create_themes()
        lessons = self._create_lessons(themes)

        # Create questions for published lessons using bulk_create
        self.stdout.write("Creating questions for lessons (bulk)...")

        published_lessons = [
            lesson
            for lesson in lessons
            if getattr(lesson, "is_published", True)
        ]
        for lesson in published_lessons:
            # compute max order for this lesson (in case DB not cleared)
            question_max = (
                Question.objects.filter(lesson=lesson)
                .aggregate(Max("order"))
                .get("order__max")
            ) or 0
            explanation_max = (
                Explanation.objects.filter(lesson=lesson)
                .aggregate(Max("order"))
                .get("order__max")
            ) or 0
            max_order = max(question_max, explanation_max)

            # build Question objects for this lesson
            questions_to_create: List[Question] = []

            # Add intro explanation at the start
            Explanation.objects.create(
                lesson=lesson,
                title="Introduction",
                text=fake.paragraph(nb_sentences=3),
                order=max_order + 1,
                is_active=True,
            )

            # Add multiple choice or writing questions
            for i in range(QUESTIONS_PER_PUBLISHED_LESSON):
                kind = random.choices(
                    [Question.Kind.MCQ, Question.Kind.WRITING],
                    weights=[1, 1],  # 50% MCQ, 50% writing
                    k=1,
                )[0]

                mid_offset = 1 if i >= 1 else 0
                questions_to_create.append(
                    Question(
                        lesson=lesson,
                        text=fake.sentence(nb_words=6).rstrip("."),
                        kind=kind,
                        order=max_order + 2 + i + mid_offset,
                        is_active=True,
                    )
                )

            # Add mid-lesson explanation after the first question
            Explanation.objects.create(
                lesson=lesson,
                title="Key ideas",
                text=fake.paragraph(nb_sentences=3),
                order=max_order + 3,
                is_active=True,
            )

            # bulk create the questions
            Question.objects.bulk_create(questions_to_create)

            created_questions = list(
                Question.objects.filter(lesson=lesson).order_by("order")
            )[-QUESTIONS_PER_PUBLISHED_LESSON:]

            # build AnswerOption or WritingPrompt objects for created questions
            options_to_create: List[AnswerOption] = []
            prompts_to_create: List[WritingPrompt] = []

            for q in created_questions:
                if q.kind == Question.Kind.MCQ:
                    num_options = random.choice([3, 4])
                    correct_index = random.randrange(num_options)

                    for opt_i in range(num_options):
                        options_to_create.append(
                            AnswerOption(
                                question=q,
                                text=fake.sentence(nb_words=4).rstrip("."),
                                is_correct=(opt_i == correct_index),
                                order=opt_i + 1,
                            )
                        )
                else:
                    prompts_to_create.append(
                        WritingPrompt(
                            question=q,
                            reference_text=fake.paragraph(nb_sentences=2),
                        )
                    )

            if options_to_create:
                AnswerOption.objects.bulk_create(options_to_create)

            if prompts_to_create:
                WritingPrompt.objects.bulk_create(prompts_to_create)

        learners = self._create_learners()
        self._create_progress(learners, themes, lessons)
        teachers = self._create_teachers(learners)

        self.stdout.write(
            self.style.SUCCESS(
                "Created "
                f"{len(themes)} themes, "
                f"{len(lessons)} lessons, "
                f"{len(learners)} learners with progress, "
                f"{len(teachers)} teachers"
            )
        )

    def _create_superuser(self) -> None:
        if User.objects.filter(username="admin").exists():
            self.stdout.write("Superuser 'admin' already exists")
            return

        AdminFactory()
        self.stdout.write("Created superuser 'admin'")

    def _setup_sites_and_oauth(self) -> None:
        # Site setup for django-allauth
        site, _ = Site.objects.update_or_create(
            id=1,
            defaults={"domain": "localhost", "name": "localhost"},
        )

        client_id = os.environ.get("GOOGLE_CLIENT_ID")
        secret = os.environ.get("GOOGLE_CLIENT_SECRET")

        # If client id or secret not set, skip social app creation
        if not client_id or not secret:
            self.stdout.write(
                f"Skipping Google SocialApp: missing "
                f"{'GOOGLE_CLIENT_ID ' if not client_id else ''}"
                f"{'GOOGLE_CLIENT_SECRET' if not secret else ''}"
            )
            return

        app, _ = SocialApp.objects.update_or_create(
            provider="google",
            defaults={
                "name": "Google",
                "client_id": client_id,
                "secret": secret,
            },
        )

        # Associate the SocialApp with the site
        app.sites.set([site])
        self.stdout.write("Seeded Site(s) + Google SocialApp")

    def _clear_data(self) -> None:
        self.stdout.write("Clearing existing data...")

        # Teaching
        TeacherPermission.objects.all().delete()
        Teacher.objects.all().delete()

        # Users
        User.objects.all().delete()
        Learner.objects.all().delete()

        # Questions
        UserQuestionAttempt.objects.all().delete()
        AnswerOption.objects.all().delete()
        Question.objects.all().delete()

        # Curriculum
        LessonProgressSnapshot.objects.all().delete()
        LessonProgress.objects.all().delete()

        Lesson.objects.all().delete()
        Theme.objects.all().delete()

    def _create_themes(self) -> list[Theme]:
        total_themes = NUM_THEMES + NUM_UNPUBLISHED_THEMES
        self.stdout.write(f"Creating {total_themes} themes (bulk)...")

        themes = []
        for i in range(total_themes):
            title = THEME_TITLES[i % len(THEME_TITLES)]
            if i >= len(THEME_TITLES):
                title = f"{title} {i // len(THEME_TITLES) + 1}"

            themes.append(
                Theme(
                    title=title,
                    description=fake.paragraph(),
                    order=i + 1,
                    is_published=(i < NUM_THEMES),
                )
            )

        return Theme.objects.bulk_create(themes)

    def _create_lessons(self, themes: list[Theme]) -> list[Lesson]:
        self.stdout.write("Creating lessons (bulk)...")

        language_levels = [level.value for level in LanguageLevel]
        lessons = []

        for theme in themes:
            num_published = random.randint(
                LESSONS_PER_THEME_MIN, LESSONS_PER_THEME_MAX
            )
            total_lessons = num_published + UNPUBLISHED_LESSONS_PER_THEME

            for i in range(total_lessons):
                lessons.append(
                    Lesson(
                        title=fake.sentence(nb_words=3).rstrip("."),
                        theme=theme,
                        description=fake.paragraph(nb_sentences=5),
                        language_level=random.choice(language_levels),
                        order=i + 1,
                        is_published=(i < num_published),
                    )
                )

        self.stdout.write(f"Creating {len(lessons)} lessons...")
        return Lesson.objects.bulk_create(lessons)

    def _create_learners(self) -> list[Learner]:
        self.stdout.write(f"Creating {NUM_LEARNERS} learners...")
        learners = []

        for _ in range(NUM_LEARNERS):
            learner = LearnerFactory()
            PermissionFactory(learner=learner)
            learners.append(learner)

        return learners

    def _create_progress(
        self,
        learners: list[Learner],
        themes: list[Theme],
        lessons: list[Lesson],
    ) -> None:
        self.stdout.write("Creating progress for learners (bulk)...")

        progress_records = []
        # Track which lessons each learner has progress on for attempt creation
        learner_lesson_progress: dict[int, list[tuple[Lesson, int, bool]]] = {}

        # Group lessons by theme and sort by language_level, then order
        lessons_by_theme: dict[int, list[Lesson]] = {}
        for lesson in lessons:
            if lesson.is_published:
                lessons_by_theme.setdefault(lesson.theme_id, []).append(lesson)

        # Sort lessons within each theme by language_level, then order
        level_order = {level.value: i for i, level in enumerate(LanguageLevel)}
        for theme_id in lessons_by_theme:
            lessons_by_theme[theme_id].sort(
                key=lambda lesson: (
                    level_order.get(lesson.language_level, 99),
                    lesson.order,
                )
            )

        # Base time for completed_at (spread completions over last 30 days)
        now = timezone.now()

        for learner in learners:
            learner_lesson_progress[learner.id] = []

            # Pick only a few themes to have progress (about 20%)
            themes_with_progress = random.sample(
                themes, k=max(1, len(themes) // 5)
            )

            completion_offset = 0  # Days ago for completed_at

            for theme in themes_with_progress:
                theme_lessons = lessons_by_theme.get(theme.id, [])
                if not theme_lessons:
                    continue

                # Progress on only the first few lessons (1-5 lessons)
                num_with_progress = random.randint(
                    1, min(5, len(theme_lessons))
                )
                lessons_to_progress = theme_lessons[:num_with_progress]

                for i, lesson in enumerate(lessons_to_progress):
                    # Earlier lessons completed, last one might be in progress
                    if i < len(lessons_to_progress) - 1:
                        completed_at = now - timedelta(
                            days=completion_offset,
                            hours=random.randint(0, 23),
                        )
                        completion_offset += random.randint(1, 3)
                        progress_records.append(
                            LessonProgress(
                                learner=learner,
                                lesson=lesson,
                                progress=100,
                                completed=True,
                                completed_at=completed_at,
                            )
                        )
                        learner_lesson_progress[learner.id].append(
                            (lesson, 100, True)
                        )
                    else:
                        # Last lesson: either completed or in-progress
                        if random.random() < 0.5:
                            completed_at = now - timedelta(
                                days=completion_offset,
                                hours=random.randint(0, 23),
                            )
                            progress_records.append(
                                LessonProgress(
                                    learner=learner,
                                    lesson=lesson,
                                    progress=100,
                                    completed=True,
                                    completed_at=completed_at,
                                )
                            )
                            learner_lesson_progress[learner.id].append(
                                (lesson, 100, True)
                            )
                        else:
                            progress_pct = random.randint(10, 90)
                            progress_records.append(
                                LessonProgress(
                                    learner=learner,
                                    lesson=lesson,
                                    progress=progress_pct,
                                    completed=False,
                                )
                            )
                            learner_lesson_progress[learner.id].append(
                                (lesson, progress_pct, False)
                            )

        LessonProgress.objects.bulk_create(progress_records)

        # Now create attempts for lessons with progress
        self._create_attempts(learners, learner_lesson_progress)

    def _create_attempts(
        self,
        learners: list[Learner],
        learner_lesson_progress: dict[int, list[tuple[Lesson, int, bool]]],
    ) -> None:
        """Create question attempts for lessons that have progress."""
        self.stdout.write("Creating question attempts for learners (bulk)...")

        attempts_to_create: List[UserQuestionAttempt] = []

        for learner in learners:
            for lesson, progress_pct, completed in learner_lesson_progress.get(
                learner.id, []
            ):
                # Get questions for this lesson
                questions = list(
                    Question.objects.filter(lesson=lesson, is_active=True)
                    .select_related("writing_prompt")
                    .prefetch_related("options")
                    .order_by("order")
                )

                if not questions:
                    continue

                # Determine how many questions to answer based on progress
                if completed:
                    num_to_answer = len(questions)
                else:
                    # Answer proportional to progress percentage
                    num_to_answer = max(
                        1, int(len(questions) * progress_pct / 100)
                    )

                questions_to_answer = questions[:num_to_answer]

                for question in questions_to_answer:
                    if question.kind == Question.Kind.MCQ:
                        options = list(question.options.all())
                        if not options:
                            continue

                        # Pick an answer - 70% chance of correct answer
                        if random.random() < 0.7:
                            correct_opts = [o for o in options if o.is_correct]
                            selected = (
                                correct_opts[0]
                                if correct_opts
                                else random.choice(options)
                            )
                        else:
                            wrong_opts = [
                                o for o in options if not o.is_correct
                            ]
                            selected = (
                                random.choice(wrong_opts)
                                if wrong_opts
                                else random.choice(options)
                            )

                        attempts_to_create.append(
                            UserQuestionAttempt(
                                learner=learner,
                                question=question,
                                selected_option=selected,
                                is_correct=selected.is_correct,
                            )
                        )

                    elif question.kind == Question.Kind.WRITING:
                        # Get reference text from writing prompt
                        reference_text = ""
                        if hasattr(question, "writing_prompt"):
                            reference_text = (
                                question.writing_prompt.reference_text or ""
                            )

                        # 70% chance of correct (matching) answer
                        if random.random() < 0.7 and reference_text:
                            written_answer = reference_text
                            is_correct = True
                        else:
                            # Generate a wrong answer
                            written_answer = fake.sentence(nb_words=6)
                            is_correct = False

                        attempts_to_create.append(
                            UserQuestionAttempt(
                                learner=learner,
                                question=question,
                                written_answer=written_answer,
                                is_correct=is_correct,
                            )
                        )

        if attempts_to_create:
            UserQuestionAttempt.objects.bulk_create(attempts_to_create)
            self.stdout.write(f"Created {len(attempts_to_create)} attempts")

    def _create_teachers(self, learners: list[Learner]) -> list[Teacher]:
        self.stdout.write(f"Creating {NUM_TEACHERS} teachers...")
        teachers = []

        for i in range(NUM_TEACHERS):
            username = f"teacher{i + 1}"
            email = f"teacher{i + 1}@example.com"

            # Check if teacher user already exists
            if User.objects.filter(username=username).exists():
                self.stdout.write(f"Teacher '{username}' already exists")
                teacher = Teacher.objects.get(email=email)
                teachers.append(teacher)
                continue

            # Create teacher user with known password for testing
            teacher_user = User.objects.create_user(
                username=username,
                email=email,
                password="password",
                role=User.UserRole.TEACHER,
            )
            # Also create learner profile so they can use the app
            Learner.objects.create(user=teacher_user, language_level="A1")

            teacher = Teacher.objects.create(
                user=teacher_user,
                email=email,
            )
            teachers.append(teacher)

            # teacher1 gets permission to ALL learners for easy testing
            # other teachers get random permissions
            for learner in learners:
                if i == 0 or random.random() < 0.7:
                    TeacherPermission.objects.create(
                        teacher=teacher,
                        learner=learner,
                        status=PermissionStatus.GRANTED,
                    )

        self.stdout.write(
            f"Created {NUM_TEACHERS} teachers (login: teacher1/password)"
        )
        return teachers
