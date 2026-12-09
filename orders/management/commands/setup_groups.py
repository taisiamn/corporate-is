from django.contrib.auth.models import Group
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Создание групп пользователей интернет-магазина"

    def handle(self, *args, **options):
        group, created = Group.objects.get_or_create(name="Managers")

        if created:
            self.stdout.write(
                self.style.SUCCESS(f"Группа {group.name} успешно создана.")
            )
        else:
            self.stdout.write(
                self.style.SUCCESS(f"Группа {group.name} уже существует.")
            )
