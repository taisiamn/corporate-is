from django.shortcuts import get_object_or_404
from django.urls import path
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from catalog.models import Product

from .serializers import (
    CartAddSerializer,
    CartSerializer,
    CartUpdateSerializer,
)
from .services import (
    add_to_cart,
    clear_cart,
    get_cart,
    remove_from_cart,
    update_quantity,
)


class CartAPIView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=CartSerializer)
    def get(self, request):
        cart = get_cart(request)
        return Response(CartSerializer(cart).data)

    @extend_schema(responses=CartSerializer)
    def delete(self, request):
        cart = get_cart(request)
        clear_cart(cart)
        return Response(CartSerializer(cart).data)


class CartAddAPIView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(request=CartAddSerializer, responses=CartSerializer)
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

        return Response(CartSerializer(cart).data)


class CartItemAPIView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(request=CartUpdateSerializer, responses=CartSerializer)
    def patch(self, request, product_id):
        serializer = CartUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        product = get_object_or_404(Product, pk=product_id)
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

        return Response(CartSerializer(cart).data)

    @extend_schema(responses=CartSerializer)
    def delete(self, request, product_id):
        product = get_object_or_404(Product, pk=product_id)
        cart = get_cart(request)

        remove_from_cart(cart, product)

        return Response(CartSerializer(cart).data)


urlpatterns = [
    path("", CartAPIView.as_view(), name="api_cart"),
    path("add/", CartAddAPIView.as_view(), name="api_cart_add"),
    path(
        "items/<int:product_id>/",
        CartItemAPIView.as_view(),
        name="api_cart_item",
    ),
]
