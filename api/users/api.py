from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth import login as auth_login
from django.contrib.auth import logout as auth_logout
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import IntegrityError
from django.http import HttpRequest, JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.csrf import ensure_csrf_cookie
from ninja import Router, Schema
from ninja.errors import HttpError

User = get_user_model()
auth_router = Router(tags=["auth"])


class LoginIn(Schema):
    username: str
    password: str


class OkOut(Schema):
    detail: str


class ErrorOut(Schema):
    detail: str


class SignupIn(Schema):
    username: str
    email: str
    password1: str
    password2: str


class SignupOut(Schema):
    detail: str
    username: str | None = None


@auth_router.get("/csrf", auth=None)
@ensure_csrf_cookie
def csrf(request: HttpRequest) -> JsonResponse:
    # Returns a CSRF token so the frontend can include it in requests.
    return JsonResponse({"csrfToken": get_token(request)})


@auth_router.post(
    "/login",
    auth=None,
    response={200: OkOut, 401: ErrorOut},
)
def login_user(
    request: HttpRequest, data: LoginIn
) -> tuple[int, dict[str, str]]:

    user = authenticate(
        request, username=data.username, password=data.password
    )
    if user is None:
        return 401, {"detail": "Invalid credentials"}

    auth_login(request, user)
    return 200, {"detail": "ok"}


@auth_router.post("/logout", response={200: OkOut})
def logout_user(request: HttpRequest) -> dict[str, str]:
    # Clear the current session (logout).
    auth_logout(request)
    return {"detail": "ok"}


@auth_router.get("/me", response={200: dict, 401: ErrorOut})
def me(request: HttpRequest) -> dict[str, str]:
    if not request.user.is_authenticated:
        raise HttpError(401, {"detail": "Not authenticated"})

    # admnins/staff cannot use the learner app
    elif request.user.is_staff or request.user.is_superuser:
        raise HttpError(403, {"detail": "Admins cannot use the learner app."})

    email = getattr(request.user, "email", "")
    return {"username": request.user.get_username(), "email": str(email)}


@auth_router.post(
    "/signup", auth=None, response={200: SignupOut, 400: ErrorOut}
)
def signup_view(request: HttpRequest, payload: SignupIn) -> dict[str, object]:

    if payload.password1 != payload.password2:
        raise HttpError(400, {"detail": "Passwords do not match."})

    try:
        validate_password(payload.password1)
    except ValidationError as e:
        raise HttpError(400, {"detail": ", ".join(e.messages)})

    try:
        user = User.objects.create_user(
            username=payload.username,
            email=payload.email,
            password=payload.password1,
        )
    except IntegrityError:
        raise HttpError(
            400,
            {"detail": "Username already exists (or email must be unique)."},
        )

    auth_login(request, user, backend=settings.AUTHENTICATION_BACKENDS[0])
    return {"detail": "ok", "username": user.get_username()}
