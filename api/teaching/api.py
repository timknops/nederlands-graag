from typing import List

from django.http import HttpRequest
from ninja import Router
from users.auth import SessionAuthTeacher
from users.models import User

from .models import PermissionStatus, Teacher, TeacherPermission
from .schemas import LearnerSummaryOut

teaching_router = Router(tags=["teaching"], auth=SessionAuthTeacher())


@teaching_router.get("/learners", response=List[LearnerSummaryOut])
def list_learners(request: HttpRequest) -> List[LearnerSummaryOut]:
    """List all learners the teacher has permission to view."""
    user: User = request.auth  # type: ignore[attr-defined]
    teacher: Teacher = user.teacher

    permissions = (
        TeacherPermission.objects.filter(
            teacher=teacher,
            status=PermissionStatus.GRANTED,
        )
        .select_related("learner", "learner__user")
        .order_by("learner__user__username")
    )

    return [
        LearnerSummaryOut(
            id=p.learner.user.id,
            username=p.learner.user.username,
            first_name=p.learner.user.first_name,
            last_name=p.learner.user.last_name,
            email=p.learner.user.email,
            language_level=p.learner.language_level,
            permission_status=p.status,
        )
        for p in permissions
    ]
