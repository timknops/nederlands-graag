import factory
from factory.django import DjangoModelFactory
from users.models import LanguageLevel, Learner, User


class UserFactory(DjangoModelFactory):
    class Meta:
        model = User

    username = factory.Sequence(lambda n: f"user{n}")
    email = factory.LazyAttribute(lambda obj: f"{obj.username}@example.com")
    role = User.UserRole.LEARNER


class AdminFactory(DjangoModelFactory):
    class Meta:
        model = User

    username = "admin"
    email = "admin@example.com"
    password = factory.PostGenerationMethodCall("set_password", "admin")
    is_staff = True
    is_superuser = True
    role = User.UserRole.TEACHER


class LearnerFactory(DjangoModelFactory):
    class Meta:
        model = Learner

    user = factory.SubFactory(UserFactory)
    language_level = LanguageLevel.A1
