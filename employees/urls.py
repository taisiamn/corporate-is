from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import DepartmentViewSet, EmployeeViewSet

router = DefaultRouter()

router.register("employees", EmployeeViewSet)
router.register("departments", DepartmentViewSet)

urlpatterns = [
    path("", include(router.urls)),
]
