import factory
from curriculum.models import (
    Lesson,
    LessonProgress,
    Theme,
    ThemeProgress,
    Question,
    AnswerOption,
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


class QuestionFactory(DjangoModelFactory):
    class Meta:
        model = Question

    lesson = factory.SubFactory(LessonFactory)
    text = factory.Faker("sentence", nb_words=8)
    difficulty = factory.Faker(
        "random_element", elements=["easy", "medium", "hard"]
    )
    order = factory.Sequence(lambda n: n)

    @factory.post_generation
    def create_answer_options(self, create, extracted, **kwargs):
        if not create:
            return

        # If specific answer options were passed in: use them
        if extracted:
            for option in extracted:
                AnswerOptionFactory(question=self, **option)
            return

        # Default: generate 3–4 answer options
        num_options = fake.random_int(min=3, max=4)

        correct_index = fake.random_int(min=0, max=num_options - 1)

        for i in range(num_options):
            AnswerOptionFactory(
                question=self,
                text=fake.sentence(nb_words=4),
                is_correct=(i == correct_index),
            )


class AnswerOptionFactory(DjangoModelFactory):
    class Meta:
        model = AnswerOption

    question = factory.SubFactory(QuestionFactory)
    text = factory.Faker("sentence", nb_words=4)
    is_correct = factory.Faker("boolean", chance=25)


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
