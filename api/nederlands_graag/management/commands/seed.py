import random

from curriculum.models import (
    LanguageLevel,
    Lesson,
    LessonProgress,
    LessonProgressSnapshot,
    Theme,
)
from django.core.management.base import BaseCommand
from faker import Faker
from users.factories import AdminFactory, LearnerFactory, PermissionFactory
from users.models import Learner, User

fake = Faker()

NUM_THEMES = 50
NUM_UNPUBLISHED_THEMES = 4
LESSONS_PER_THEME_MIN = 5
LESSONS_PER_THEME_MAX = 30
UNPUBLISHED_LESSONS_PER_THEME = 2
NUM_LEARNERS = 3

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

        self._create_superuser()
        themes = self._create_themes()
        lessons = self._create_lessons(themes)
        learners = self._create_learners()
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
            PermissionFactory(learner=learner)  # create permissions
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

        for learner in learners:
            # First 2 themes: complete ALL published lessons
            completed_theme_ids = {t.id for t in themes[:2]}
            for lesson in lessons:
                is_in_completed = lesson.theme_id in completed_theme_ids
                if is_in_completed and lesson.is_published:
                    progress_records.append(
                        LessonProgress(
                            learner=learner,
                            lesson=lesson,
                            progress=100,
                            completed=True,
                        )
                    )

            # Next 2 themes: partial progress
            partial_theme_ids = {t.id for t in themes[2:4]}
            lessons_in_partial = [
                lesson
                for lesson in lessons
                if lesson.theme_id in partial_theme_ids and lesson.is_published
            ]

            # Add progress to ~50% of lessons in those themes
            lessons_to_progress = random.sample(
                lessons_in_partial, k=len(lessons_in_partial) // 2
            )

            for i, lesson in enumerate(lessons_to_progress):
                # First half completed, rest in progress
                if i < len(lessons_to_progress) // 2:
                    progress_records.append(
                        LessonProgress(
                            learner=learner,
                            lesson=lesson,
                            progress=100,
                            completed=True,
                        )
                    )
                else:
                    progress_records.append(
                        LessonProgress(
                            learner=learner,
                            lesson=lesson,
                            progress=random.randint(10, 90),
                            completed=False,
                        )
                    )

        LessonProgress.objects.bulk_create(progress_records)
