import factory
from curriculum.models import (
    Lesson,
    LessonProgress,
    Theme,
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


class LessonProgressFactory(DjangoModelFactory):
    class Meta:
        model = LessonProgress

    learner = factory.SubFactory(LearnerFactory)
    lesson = factory.SubFactory(LessonFactory)
    progress = factory.Faker("random_int", min=0, max=100)
    completed = factory.LazyAttribute(lambda obj: obj.progress == 100)
