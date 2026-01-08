from __future__ import annotations

import os
import random
from typing import List

from allauth.socialaccount.models import SocialApp
from curriculum.factories import (
    ExerciseFactory,
    ExerciseProgressFactory,
    LessonFactory,
    LessonProgressFactory,
    ThemeFactory,
    ThemeProgressFactory,
)
from curriculum.models import (
    Exercise,
    ExerciseProgress,
    Lesson,
    LessonProgress,
    LessonProgressSnapshot,
    Theme,
    ThemeProgress,
    ThemeProgressSnapshot,
)
from django.contrib.sites.models import Site
from django.core.management.base import BaseCommand
from django.db.models import Max
from faker import Faker
from questions.models import AnswerOption, Question, UserQuestionAttempt
from users.factories import AdminFactory, LearnerFactory, PermissionFactory
from users.models import Learner, User

NUM_THEMES = 10
NUM_UNPUBLISHED_THEMES = 2
LESSONS_PER_THEME = 50
UNPUBLISHED_LESSONS_PER_THEME = 2
NUM_LEARNERS = 3
QUESTIONS_PER_PUBLISHED_LESSON = 2

fake = Faker()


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
        exercises = self._create_exercises(lessons)

        # Create questions for published lessons using bulk_create
        self.stdout.write("Creating questions for lessons (bulk)...")

        published_lessons = [
            lesson
            for lesson in lessons
            if getattr(lesson, "is_published", True)
        ]
        for lesson in published_lessons:
            # compute max order for this lesson (in case DB not cleared)
            max_order = (
                Question.objects.filter(lesson=lesson)
                .aggregate(Max("order"))
                .get("order__max")
            ) or 0

            # build Question objects for this lesson
            questions_to_create: List[Question] = []
            for i in range(QUESTIONS_PER_PUBLISHED_LESSON):
                q = Question(
                    lesson=lesson,
                    text=fake.sentence(nb_words=6).rstrip("."),
                    kind=Question.Kind.MCQ,
                    order=max_order + i + 1,
                    is_active=True,
                )
                questions_to_create.append(q)

            # bulk create the questions
            Question.objects.bulk_create(questions_to_create)

            created_questions = list(
                Question.objects.filter(lesson=lesson).order_by("order")
            )[-QUESTIONS_PER_PUBLISHED_LESSON:]

            # build AnswerOption objects for created questions
            options_to_create: List[AnswerOption] = []
            for q in created_questions:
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

            # bulk create options
            AnswerOption.objects.bulk_create(options_to_create)

        learners = self._create_learners()
        self._create_progress(learners, themes, lessons, exercises)

        self.stdout.write(
            self.style.SUCCESS(
                "Created "
                f"{len(themes)} themes, "
                f"{len(lessons)} lessons, "
                f"{len(exercises)} exercises, "
                f"{len(learners)} learners with progress"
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

        # Users
        User.objects.all().delete()
        Learner.objects.all().delete()

        # Questions
        UserQuestionAttempt.objects.all().delete()
        AnswerOption.objects.all().delete()
        Question.objects.all().delete()

        # Curriculum
        LessonProgressSnapshot.objects.all().delete()
        ThemeProgressSnapshot.objects.all().delete()
        ExerciseProgress.objects.all().delete()
        LessonProgress.objects.all().delete()
        ThemeProgress.objects.all().delete()
        Exercise.objects.all().delete()

        Lesson.objects.all().delete()
        Theme.objects.all().delete()

    def _create_themes(self) -> list:
        self.stdout.write(f"Creating {NUM_THEMES} published themes...")
        themes = [ThemeFactory(order=i + 1) for i in range(NUM_THEMES)]

        self.stdout.write(
            f"Creating {NUM_UNPUBLISHED_THEMES} unpublished themes..."
        )
        for i in range(NUM_UNPUBLISHED_THEMES):
            themes.append(
                ThemeFactory(order=NUM_THEMES + i + 1, is_published=False)
            )

        return themes

    def _create_lessons(self, themes: list) -> list:
        self.stdout.write(f"Creating {LESSONS_PER_THEME} lessons per theme...")
        lessons = []
        for theme in themes:
            for i in range(LESSONS_PER_THEME):
                lessons.append(LessonFactory(theme=theme, order=i + 1))
            # Add some unpublished lessons
            for i in range(UNPUBLISHED_LESSONS_PER_THEME):
                lessons.append(
                    LessonFactory(
                        theme=theme,
                        order=LESSONS_PER_THEME + i + 1,
                        is_published=False,
                    )
                )
        return lessons

    def _create_exercises(self, lessons: list) -> list:
        self.stdout.write("Creating 2 to 5 exercises per lesson...")
        exercises: list[Exercise] = []
        for lesson in lessons:
            count = random.randint(2, 5)
            for i in range(count):
                exercises.append(
                    ExerciseFactory(
                        lesson=lesson,
                        order=i + 1,
                        is_published=lesson.is_published,
                    )
                )
        return exercises

    def _create_learners(self) -> list:
        self.stdout.write(f"Creating {NUM_LEARNERS} learners...")
        learners = []

        for _ in range(NUM_LEARNERS):
            learner = LearnerFactory()
            PermissionFactory(learner=learner)
            learners.append(learner)

        return learners

    def _create_progress(
        self, learners: list, themes: list, lessons: list, exercises: list
    ) -> None:
        self.stdout.write("Creating progress for learners...")

        exercises_by_lesson: dict[int, list[Exercise]] = {}
        for exercise in exercises:
            exercises_by_lesson.setdefault(exercise.lesson_id, []).append(
                exercise
            )
        for learner in learners:
            # Progress for first 3 themes
            for theme in themes[:3]:
                ThemeProgressFactory(learner=learner, theme=theme)

            # Get lessons from first 3 themes only
            themes_with_progress = themes[:3]
            lessons_in_themes = [
                lesson
                for lesson in lessons
                if lesson.theme in themes_with_progress
            ]

            # Add progress to ~40% of lessons in those themes
            lessons_to_progress = random.sample(
                lessons_in_themes, k=min(len(lessons_in_themes), 25)
            )

            for i, lesson in enumerate(lessons_to_progress):
                # First 5 lessons are completed
                if i < 5:
                    lp = LessonProgressFactory(
                        learner=learner,
                        lesson=lesson,
                        progress=100,
                        completed=True,
                    )
                else:
                    # Rest have random progress (not completed)
                    lp = LessonProgressFactory(
                        learner=learner,
                        lesson=lesson,
                        progress=random.randint(10, 90),
                        completed=False,
                    )

                lesson_exercises = exercises_by_lesson.get(lesson.id, [])
                if not lesson_exercises:
                    continue

                if lp.completed:
                    for ex in lesson_exercises:
                        ExerciseProgressFactory(
                            learner=learner,
                            exercise=ex,
                            progress=100,
                            completed=True,
                        )
                else:
                    num_exercises = random.randint(1, len(lesson_exercises))
                    for ex in random.sample(lesson_exercises, k=num_exercises):
                        progress_value = random.randint(5, 100)
                        ExerciseProgressFactory(
                            learner=learner,
                            exercise=ex,
                            progress=progress_value,
                            completed=progress_value == 100,
                        )
