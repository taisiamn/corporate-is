from django.shortcuts import get_object_or_404
from django.urls import path
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from catalog.models import Product

from .serializers import (
    CartAddSerializer,
    CartMergeSerializer,
    CartSerializer,
    CartUpdateSerializer,
)
from .services import (
    add_to_cart,
    clear_cart,
    get_cart,
    merge_guest_items,
    remove_from_cart,
    update_quantity,
)


def cart_response(request, cart):
    cart = type(cart).objects.prefetch_related("items__product").get(pk=cart.pk)

    serializer = CartSerializer(
        cart,
        context={"request": request},
    )

    return Response(serializer.data)


class CartAPIView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=CartSerializer)
    def get(self, request):
        cart = get_cart(request)
        return cart_response(request, cart)

    @extend_schema(responses=CartSerializer)
    def delete(self, request):
        cart = get_cart(request)
        clear_cart(cart)
        return cart_response(request, cart)


class CartAddAPIView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(
        request=CartAddSerializer,
        responses=CartSerializer,
    )
    def post(self, request):
        serializer = CartAddSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        product = get_object_or_404(
            Product,
            pk=serializer.validated_data["product_id"],
            is_active=True,
        )

        cart = get_cart(request)

        try:
            add_to_cart(
                cart,
                product,
                serializer.validated_data["quantity"],
            )
        except ValueError as error:
            return Response(
                {"detail": str(error)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return cart_response(request, cart)


class CartItemAPIView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(
        request=CartUpdateSerializer,
        responses=CartSerializer,
    )
    def patch(self, request, product_id):
        serializer = CartUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        product = get_object_or_404(
            Product,
            pk=product_id,
        )

        cart = get_cart(request)

        try:
            update_quantity(
                cart,
                product,
                serializer.validated_data["quantity"],
            )
        except ValueError as error:
            return Response(
                {"detail": str(error)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return cart_response(request, cart)

    @extend_schema(responses=CartSerializer)
    def delete(self, request, product_id):
        product = get_object_or_404(
            Product,
            pk=product_id,
        )

        cart = get_cart(request)
        remove_from_cart(cart, product)

        return cart_response(request, cart)


class CartMergeAPIView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        request=CartMergeSerializer,
        responses=CartSerializer,
    )
    def post(self, request):
        serializer = CartMergeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        cart = get_cart(request)

        merge_guest_items(
            cart,
            serializer.validated_data["items"],
        )

        return cart_response(request, cart)


urlpatterns = [
    path(
        "",
        CartAPIView.as_view(),
        name="api_cart",
    ),
    path(
        "add/",
        CartAddAPIView.as_view(),
        name="api_cart_add",
    ),
    path(
        "merge/",
        CartMergeAPIView.as_view(),
        name="api_cart_merge",
    ),
    path(
        "items/<int:product_id>/",
        CartItemAPIView.as_view(),
        name="api_cart_item",
    ),
]
