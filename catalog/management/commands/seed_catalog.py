from django.core.management.base import BaseCommand

from catalog.models import Category, Product


class Command(BaseCommand):
    help = "Наполнение каталога тестовыми товарами"

    def handle(self, *args, **options):
        electronics, _ = Category.objects.get_or_create(
            name="Электроника",
            defaults={"slug": "electronics"},
        )

        categories = {}

        for name, slug in [
            ("Ноутбуки", "laptops"),
            ("Смартфоны", "smartphones"),
            ("Аксессуары", "accessories"),
        ]:
            category, _ = Category.objects.get_or_create(
                name=name,
                defaults={
                    "slug": slug,
                    "parent": electronics,
                },
            )
            categories[slug] = category

        products = [
            (
                "Ноутбук Lenovo IdeaPad 3",
                "lenovo-ideapad-3",
                "NB002",
                "laptops",
                54990,
                59990,
                12,
            ),
            (
                "Ноутбук Acer Aspire 5",
                "acer-aspire-5",
                "NB003",
                "laptops",
                64990,
                None,
                8,
            ),
            (
                "Ноутбук HP Pavilion 15",
                "hp-pavilion-15",
                "NB004",
                "laptops",
                69990,
                74990,
                5,
            ),
            (
                "Смартфон Samsung Galaxy A55",
                "samsung-a55",
                "SM001",
                "smartphones",
                34990,
                39990,
                20,
            ),
            (
                "Смартфон Apple iPhone 15",
                "iphone-15",
                "SM002",
                "smartphones",
                79990,
                None,
                10,
            ),
            (
                "Смартфон Xiaomi Redmi Note 13",
                "redmi-note-13",
                "SM003",
                "smartphones",
                19990,
                22990,
                25,
            ),
            (
                "Беспроводная мышь Logitech",
                "logitech-mouse",
                "AC001",
                "accessories",
                2490,
                None,
                30,
            ),
            (
                "Клавиатура Logitech",
                "logitech-keyboard",
                "AC002",
                "accessories",
                3990,
                4490,
                15,
            ),
            (
                "Наушники Sony",
                "sony-headphones",
                "AC003",
                "accessories",
                5990,
                6990,
                18,
            ),
            (
                "Зарядное устройство USB-C",
                "usb-c-charger",
                "AC004",
                "accessories",
                1990,
                None,
                40,
            ),
            ("Сумка для ноутбука", "laptop-bag", "AC005", "accessories", 2990, None, 0),
        ]

        created_count = 0

        for name, slug, sku, category, price, old_price, stock in products:
            product, created = Product.objects.get_or_create(
                sku=sku,
                defaults={
                    "name": name,
                    "slug": slug,
                    "category": categories[category],
                    "description": f"{name}. Товар интернет-магазина.",
                    "price": price,
                    "old_price": old_price,
                    "stock": stock,
                    "is_active": True,
                },
            )

            if created:
                created_count += 1

        self.stdout.write(
            self.style.SUCCESS(f"Каталог заполнен. Новых товаров: {created_count}")
        )
