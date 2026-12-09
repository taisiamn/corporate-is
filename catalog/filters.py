import django_filters
from django.db.models import F

from .models import Category, Product


class ProductFilter(django_filters.FilterSet):
    category = django_filters.CharFilter(
        method="filter_category",
    )

    q = django_filters.CharFilter(
        method="filter_search",
    )

    price_min = django_filters.NumberFilter(
        field_name="price",
        lookup_expr="gte",
    )

    price_max = django_filters.NumberFilter(
        field_name="price",
        lookup_expr="lte",
    )

    in_stock = django_filters.BooleanFilter(
        method="filter_in_stock",
    )

    on_sale = django_filters.BooleanFilter(
        method="filter_on_sale",
    )

    ordering = django_filters.OrderingFilter(
        fields=(
            ("price", "price"),
            ("name", "name"),
            ("created_at", "created_at"),
            ("rating", "rating"),
        ),
    )

    class Meta:
        model = Product
        fields = []

    def filter_category(self, queryset, name, value):
        category = Category.objects.filter(
            slug=value,
        ).first()

        if category is None:
            return queryset.none()

        return queryset.filter(category_id__in=category.get_descendant_ids())

    def filter_search(self, queryset, name, value):
        results = queryset.search(value)

        if results.exists():
            return results

        return queryset.similar_to(value)

    def filter_in_stock(self, queryset, name, value):
        if value:
            return queryset.filter(stock__gt=0)

        return queryset

    def filter_on_sale(self, queryset, name, value):
        if value:
            return queryset.filter(old_price__gt=F("price"))

        return queryset
