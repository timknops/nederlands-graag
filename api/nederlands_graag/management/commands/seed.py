import random

from curriculum.factories import (
    LessonFactory,
    LessonProgressFactory,
    ThemeFactory,
    ThemeProgressFactory,
    QuestionFactory
)
from curriculum.models import (
    Lesson,
    LessonProgress,
    LessonProgressSnapshot,
    Theme,
    ThemeProgress,
    ThemeProgressSnapshot,
)
from django.core.management.base import BaseCommand
from users.factories import AdminFactory, LearnerFactory
from users.models import Learner, User

NUM_THEMES = 10
NUM_UNPUBLISHED_THEMES = 2
LESSONS_PER_THEME = 50
UNPUBLISHED_LESSONS_PER_THEME = 2
NUM_LEARNERS = 3
QUESTIONS_PER_LESSON = (1, 3)  # random between 1–3 questions per lesson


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

        self._create_superuser()
        themes = self._create_themes()
        lessons = self._create_lessons(themes)
        learners = self._create_learners()
        self._create_questions(lessons)
        self._create_progress(learners, themes, lessons)

        self.stdout.write(
            self.style.SUCCESS(
                f"Created {len(themes)} themes, "
                f"{len(lessons)} lessons, "
                f"{len(learners)} learners with progress"
            )
        )

    def _create_superuser(self) -> None:
        if User.objects.filter(username="admin").exists():
            self.stdout.write("Superuser 'admin' already exists")
            return

        AdminFactory()
        self.stdout.write("Created superuser 'admin'")

    def _clear_data(self) -> None:
        self.stdout.write("Clearing existing data...")

        # Users
        User.objects.all().delete()
        Learner.objects.all().delete()

        # Curriculum
        LessonProgressSnapshot.objects.all().delete()
        ThemeProgressSnapshot.objects.all().delete()
        LessonProgress.objects.all().delete()
        ThemeProgress.objects.all().delete()

        # Questions
        from curriculum.models import Question, AnswerOption
        AnswerOption.objects.all().delete()
        Question.objects.all().delete()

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
                LessonFactory(
                    theme=theme,
                    order=LESSONS_PER_THEME + i + 1,
                    is_published=False,
                )
        return lessons

    def _create_learners(self) -> list:
        self.stdout.write(f"Creating {NUM_LEARNERS} learners...")
        return [LearnerFactory() for _ in range(NUM_LEARNERS)]
    
    def _create_questions(self, lessons: list) -> None:
        self.stdout.write("Creating questions for lessons...")

        for lesson in lessons:
            num_questions = random.randint(*QUESTIONS_PER_LESSON)

            for _ in range(num_questions):
                QuestionFactory(lesson=lesson)

    def _create_progress(
        self, learners: list, themes: list, lessons: list
    ) -> None:
        self.stdout.write("Creating progress for learners...")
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
                    LessonProgressFactory(
                        learner=learner,
                        lesson=lesson,
                        progress=100,
                        completed=True,
                    )
                else:
                    # Rest have random progress (not completed)
                    LessonProgressFactory(
                        learner=learner,
                        lesson=lesson,
                        progress=random.randint(10, 90),
                        completed=False,
                    )
