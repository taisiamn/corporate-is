from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import User


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    fieldsets = UserAdmin.fieldsets + (
        (
            "Дополнительная информация",
            {"fields": ("phone", "employee")},
        ),
    )

    list_display = (
        "username",
        "email",
        "phone",
        "employee",
        "is_staff",
    )
