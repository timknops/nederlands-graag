from ninja.errors import HttpError
from users.models import Learner

from .models import PermissionStatus, Teacher, TeacherPermission


def get_permitted_learner(teacher: Teacher, learner_id: int) -> Learner:
    """
    Verify teacher has granted permission to view this learner.

    Args:
        teacher: The teacher making the request.
        learner_id: The user ID of the learner to access.

    Returns:
        The Learner instance if permission is granted.

    Raises:
        HttpError(403): If the teacher doesn't have permission.
    """
    permission = (
        TeacherPermission.objects.filter(
            teacher=teacher,
            learner__user_id=learner_id,
            status=PermissionStatus.GRANTED,
        )
        .select_related("learner", "learner__user")
        .first()
    )

    if not permission:
        raise HttpError(403, "No permission to view this learner")

    return permission.learner
