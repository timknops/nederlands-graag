"""
URL configuration for nederlands_graag project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/5.2/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""

from curriculum.api import curriculum_router
from debug_toolbar.toolbar import debug_toolbar_urls
from django.contrib import admin
from django.urls import include, path
from ninja import NinjaAPI
from ninja.security import django_auth
from questions.api import questions_router
from teaching.api import teaching_router
from users.api import auth_router, profile_router, users_router

api = NinjaAPI(auth=django_auth)

api.add_router("curriculum", curriculum_router)
api.add_router("users", users_router)
api.add_router("profile", profile_router)
api.add_router("questions", questions_router)
api.add_router("teaching", teaching_router)

api.add_router("auth", auth_router)

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/", api.urls),
    path("api/v1/accounts/", include("allauth.urls")),
] + debug_toolbar_urls()
