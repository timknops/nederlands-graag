import random
from typing import Optional

import factory
from factory.django import DjangoModelFactory
from faker import Faker
from django.db.models import Max

from curriculum.factories import LessonFactory
from .models import Question, AnswerOption

fake = Faker()


class QuestionFactory(DjangoModelFactory):
    """Create a Question and 3–4 AnswerOption rows with one correct option.

    Usage:
      QuestionFactory(lesson=some_lesson)
    If no `lesson` is provided a `Lesson` is created via `LessonFactory`.
    """
    class Meta:
        model = Question

    lesson = factory.SubFactory(LessonFactory)
    text = factory.LazyFunction(lambda: fake.sentence(nb_words=6).rstrip("."))
    kind = Question.Kind.MCQ
    # default target level to the lesson's language level
    target_level = factory.LazyAttribute(lambda obj: obj.lesson.language_level)
    order = 0
    is_active = True

    @factory.post_generation
    def finalize_order_and_options(
        self,
        create: bool,
        extracted: Optional[int],
        **kwargs,
    ):
        """Set per-lesson order and (when creating) attach 3–4 options."""
        if not create:
            return

        if self.order == 0:
            max_order = (
                Question.objects.filter(lesson=self.lesson)
                .exclude(pk=self.pk)
                .aggregate(Max("order"))
                .get("order__max")
            )
            self.order = (max_order or 0) + 1
            self.save(update_fields=["order"])

        # Create 3 or 4 answer options and set exactly one as correct.
        num_options = random.choice([3, 4])
        correct_index = random.randrange(num_options)

        for i in range(num_options):
            AnswerOption.objects.create(
                question=self,
                text=fake.sentence(nb_words=4).rstrip("."),
                is_correct=(i == correct_index),
                order=i + 1,
            )