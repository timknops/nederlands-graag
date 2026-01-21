from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string
from users.models import Learner, ReminderEmailLog


def send_daily_reminder_email(*, learner: Learner) -> None:
    user = learner.user
    if not user.email:
        return

    subject = "Daily reminder — Nederlands Graag"

    frontend_url = getattr(
        settings, "FRONTEND_URL", "http://localhost:5173"
    ).rstrip("/")
    login_url = f"{frontend_url}/login"

    goals = list(learner.learning_goals or [])

    context = {
        "username": user.get_username(),
        "goals": goals,
        "login_url": login_url,
    }

    text_body = render_to_string("daily_reminder.txt", context)
    html_body = render_to_string("daily_reminder.html", context)

    msg = EmailMultiAlternatives(
        subject=subject,
        body=text_body,  # fallback if HTML is not supported by mail client
        from_email=getattr(settings, "DEFAULT_FROM_EMAIL", None),
        to=[str(user.email)],
    )
    msg.attach_alternative(html_body, "text/html")
    msg.send(fail_silently=False)

    ReminderEmailLog.objects.create(
        learner=learner,
        subject=subject,
    )


def send_teacher_invitation_email(
    *, to_email: str, inviter_username: str
) -> None:
    subject = "You're invited to join Nederlands Graag as a teacher"

    frontend_url = getattr(
        settings, "FRONTEND_URL", "http://localhost:5173"
    ).rstrip("/")
    signup_url = f"{frontend_url}/register"

    context = {
        "to_email": to_email,
        "inviter_username": inviter_username,
        "signup_url": signup_url,
    }

    text_body = render_to_string("teacher_invite.txt", context)
    html_body = render_to_string("teacher_invite.html", context)

    msg = EmailMultiAlternatives(
        subject=subject,
        body=text_body,
        from_email=getattr(settings, "DEFAULT_FROM_EMAIL", None),
        to=[to_email],
    )
    msg.attach_alternative(html_body, "text/html")
    msg.send(fail_silently=False)
