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

        for learner in learners:
            # Pick only a few themes to have progress (about 20%)
            themes_with_progress = random.sample(
                themes, k=max(1, len(themes) // 5)
            )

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
                        progress_records.append(
                            LessonProgress(
                                learner=learner,
                                lesson=lesson,
                                progress=100,
                                completed=True,
                            )
                        )
                    else:
                        # Last lesson: either completed or in-progress
                        if random.random() < 0.5:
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
