import factory
from factory.django import DjangoModelFactory
from users.factories import LearnerFactory
from users.models import User

from .models import PermissionStatus, Teacher, TeacherPermission


class TeacherUserFactory(DjangoModelFactory):
    class Meta:
        model = User

    username = factory.Sequence(lambda n: f"teacher{n}")
    email = factory.LazyAttribute(lambda obj: f"{obj.username}@example.com")
    password = factory.PostGenerationMethodCall("set_password", "password")
    role = User.UserRole.TEACHER


class TeacherFactory(DjangoModelFactory):
    class Meta:
        model = Teacher

    user = factory.SubFactory(TeacherUserFactory)
    email = factory.LazyAttribute(lambda obj: obj.user.email)


class TeacherStubFactory(DjangoModelFactory):
    """Factory for teacher stubs (no user attached)."""

    class Meta:
        model = Teacher

    user = None
    email = factory.Sequence(lambda n: f"teacher_stub{n}@example.com")


class TeacherPermissionFactory(DjangoModelFactory):
    class Meta:
        model = TeacherPermission

    teacher = factory.SubFactory(TeacherFactory)
    learner = factory.SubFactory(LearnerFactory)
    status = PermissionStatus.GRANTED
