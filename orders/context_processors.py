from .permissions import is_manager


def manager_access(request):
    return {"has_manager_access": is_manager(request.user)}
