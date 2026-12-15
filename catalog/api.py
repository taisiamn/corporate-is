from django.db import IntegrityError, transaction
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import (
    permissions,
    serializers,
    status,
    viewsets,
)
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.routers import DefaultRouter

from .filters import ProductFilter
from .models import Category, Product, Review
from .serializers import (
    CategorySerializer,
    ProductSerializer,
    ReviewSerializer,
)


class SearchSuggestionSerializer(serializers.Serializer):
    suggestion = serializers.CharField(allow_null=True)


class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Category.objects.select_related("parent")
    serializer_class = CategorySerializer
    permission_classes = [permissions.AllowAny]
    lookup_field = "slug"
    pagination_class = None


class ProductViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = ProductSerializer
    permission_classes = [permissions.AllowAny]
    lookup_field = "slug"

    filter_backends = [DjangoFilterBackend]
    filterset_class = ProductFilter

    def get_queryset(self):
        return (
            Product.objects.active()
            .select_related("category__parent")
            .with_rating()
            .order_by("-created_at", "pk")
        )

    @extend_schema(
        parameters=[
            OpenApiParameter(
                name="q",
                type=str,
                description="Поисковый запрос",
            ),
        ],
        responses=SearchSuggestionSerializer,
    )
    @action(
        detail=False,
        methods=["get"],
        pagination_class=None,
        filter_backends=[],
    )
    def suggestions(self, request):
        query = request.query_params.get("q", "").strip()

        if len(query) < 3 or len(query) > 200:
            return Response({"suggestion": None})

        products = Product.objects.active()

        if products.search(query).exists():
            return Response({"suggestion": None})

        product = products.similar_to(query).first()

        return Response(
            {
                "suggestion": product.name if product else None,
            }
        )

    @extend_schema(methods=["GET"], responses=ReviewSerializer(many=True))
    @extend_schema(
        methods=["POST"], request=ReviewSerializer, responses={201: ReviewSerializer}
    )
    @action(
        detail=True,
        methods=["get", "post"],
        permission_classes=[permissions.IsAuthenticatedOrReadOnly],
    )
    def reviews(self, request, slug=None):
        product = self.get_object()

        if request.method == "GET":
            reviews = product.reviews.filter(is_published=True).select_related("author")

            serializer = ReviewSerializer(
                reviews,
                many=True,
            )

            return Response(serializer.data)

        serializer = ReviewSerializer(
            data=request.data,
        )

        serializer.is_valid(raise_exception=True)

        if Review.objects.filter(
            product=product,
            author=request.user,
        ).exists():
            raise serializers.ValidationError("Вы уже оставили отзыв на этот товар.")

        try:
            with transaction.atomic():
                serializer.save(
                    product=product,
                    author=request.user,
                )
        except IntegrityError:
            raise serializers.ValidationError("Не удалось сохранить отзыв.")

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED,
        )


router = DefaultRouter()

router.register(
    "categories",
    CategoryViewSet,
)

router.register(
    "products",
    ProductViewSet,
    basename="product",
)

urlpatterns = router.urls
