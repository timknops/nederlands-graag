import factory
from curriculum.models import (
    Exercise,
    ExerciseProgress,
    ExerciseType,
    Lesson,
    LessonProgress,
    Theme,
    ThemeProgress,
)
from factory.django import DjangoModelFactory
from faker import Faker
from users.factories import LearnerFactory
from users.models import LanguageLevel

fake = Faker()


class ThemeFactory(DjangoModelFactory):
    class Meta:
        model = Theme

    title = factory.Iterator(
        [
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
        ]
    )
    description = factory.Faker("paragraph")
    order = factory.Sequence(lambda n: n + 1)
    is_published = True


class LessonFactory(DjangoModelFactory):
    class Meta:
        model = Lesson

    title = factory.LazyAttribute(
        lambda _: fake.sentence(nb_words=3).rstrip(".")
    )
    theme = factory.SubFactory(ThemeFactory)
    description = factory.Faker("paragraph", nb_sentences=5)
    language_level = factory.Faker(
        "random_element", elements=[level.value for level in LanguageLevel]
    )
    order = factory.Sequence(lambda n: n + 1)
    is_published = True


class ExerciseFactory(DjangoModelFactory):
    class Meta:
        model = Exercise

    title = factory.LazyAttribute(
        lambda _: fake.sentence(nb_words=2).rstrip(".")
    )
    lesson = factory.SubFactory(LessonFactory)
    exercise_type = factory.Faker(
        "random_element",
        elements=[choice.value for choice in ExerciseType],
    )
    order = factory.Sequence(lambda n: n + 1)
    is_published = True


class ThemeProgressFactory(DjangoModelFactory):
    class Meta:
        model = ThemeProgress

    learner = factory.SubFactory(LearnerFactory)
    theme = factory.SubFactory(ThemeFactory)
    progress = factory.Faker("random_int", min=0, max=100)
    completed = factory.LazyAttribute(lambda obj: obj.progress == 100)


class LessonProgressFactory(DjangoModelFactory):
    class Meta:
        model = LessonProgress

    learner = factory.SubFactory(LearnerFactory)
    lesson = factory.SubFactory(LessonFactory)
    progress = factory.Faker("random_int", min=0, max=100)
    completed = factory.LazyAttribute(lambda obj: obj.progress == 100)


class ExerciseProgressFactory(DjangoModelFactory):
    class Meta:
        model = ExerciseProgress

    learner = factory.SubFactory(LearnerFactory)
    exercise = factory.SubFactory(ExerciseFactory)
    progress = factory.Faker("random_int", min=0, max=100)
    completed = factory.LazyAttribute(lambda obj: obj.progress == 100)
