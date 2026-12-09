from django.contrib.auth.models import Group, Permission
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Создание групп и назначение прав пользователей"

    def handle(self, *args, **options):
        group, created = Group.objects.get_or_create(
            name="Managers",
        )

        permission = Permission.objects.get(
            content_type__app_label="orders",
            content_type__model="order",
            codename="view_order",
        )

        group.permissions.add(permission)

        self.stdout.write(
            self.style.SUCCESS(
                "Группа Managers настроена. Право orders.view_order назначено."
            )
        )
