from django.contrib import admin

from .models import Department, Employee


@admin.register(Department)
class DepartmentAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "description")
    search_fields = ("name",)


@admin.register(Employee)
class EmployeeAdmin(admin.ModelAdmin):
    list_display = ("id", "full_name", "position", "department", "hired_at")
    list_filter = ("department", "hired_at")
    search_fields = ("full_name", "position")

    def get_queryset(self, request):
        queryset = super().get_queryset(request)
        return queryset.select_related("department")
