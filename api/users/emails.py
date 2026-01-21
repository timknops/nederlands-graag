from django.conf import settings
from django.core.mail import send_mail
from users.models import Learner, ReminderEmailLog


def send_daily_reminder_email(*, learner: Learner) -> None:
    user = learner.user
    if not user.email:
        return

    subject = "Daily reminder — Nederlands Graag"
    goals = learner.learning_goals or []
    goals_text = (
        "\n".join(f"- {g}" for g in goals) if goals else "- (no goals set)"
    )

    message = (
        f"Hi {user.get_username()},\n\n"
        f"Here is your daily reminder.\n\n"
        f"Your learning goals:\n{goals_text}\n\n"
        f"Good luck today!\n"
    )

    send_mail(
        subject=subject,
        message=message,
        from_email=getattr(settings, "DEFAULT_FROM_EMAIL", None),
        recipient_list=[str(user.email)],
        fail_silently=False,
    )

    ReminderEmailLog.objects.create(
        learner=learner,
        subject=subject,
    )
