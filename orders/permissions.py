from rest_framework.permissions import BasePermission


def is_manager(user):
    return user.is_authenticated and (
        user.is_superuser or user.groups.filter(name="Managers").exists()
    )


class IsManager(BasePermission):
    message = "Доступ разрешён только менеджерам."

    def has_permission(self, request, view):
        return is_manager(request.user)
