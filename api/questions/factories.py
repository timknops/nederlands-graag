import random
from typing import Optional

import factory
from curriculum.factories import LessonFactory
from django.db.models import Max
from factory.django import DjangoModelFactory
from faker import Faker

from .models import AnswerOption, Explanation, Question, WritingPrompt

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
    order = 0
    is_active = True

    class Params:
        mcq = factory.Trait(
            kind=Question.Kind.MCQ,
        )
        writing = factory.Trait(
            kind=Question.Kind.WRITING,
        )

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
            explanation_max = (
                Explanation.objects.filter(lesson=self.lesson)
                .aggregate(Max("order"))
                .get("order__max")
            )
            self.order = (max(max_order or 0, explanation_max or 0)) + 1
            self.save(update_fields=["order"])

        # Create 3 or 4 answer options and set exactly one as correct.
        if self.kind == Question.Kind.MCQ:
            num_options = random.choice([3, 4])
            correct_index = random.randrange(num_options)

            for i in range(num_options):
                AnswerOption.objects.create(
                    question=self,
                    text=fake.sentence(nb_words=4).rstrip("."),
                    is_correct=(i == correct_index),
                    order=i + 1,
                )

        # Create a WritingPrompt.
        elif self.kind == Question.Kind.WRITING:
            WritingPrompt.objects.create(
                question=self,
                reference_text=fake.paragraph(),
            )


class ExplanationFactory(DjangoModelFactory):
    class Meta:
        model = Explanation

    lesson = factory.SubFactory(LessonFactory)
    text = factory.LazyFunction(lambda: fake.sentence(nb_words=10).rstrip("."))
    order = 0
    is_active = True

    @factory.post_generation
    def finalize_order(self, create: bool, extracted: Optional[int], **kwargs):
        if not create:
            return

        if self.order == 0:
            question_max = (
                Question.objects.filter(lesson=self.lesson)
                .aggregate(Max("order"))
                .get("order__max")
            )
            explanation_max = (
                Explanation.objects.filter(lesson=self.lesson)
                .exclude(pk=self.pk)
                .aggregate(Max("order"))
                .get("order__max")
            )
            self.order = (max(question_max or 0, explanation_max or 0)) + 1
            self.save(update_fields=["order"])
