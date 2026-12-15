from django.shortcuts import get_object_or_404
from django.urls import path
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from cart.services import get_cart

from .models import Order
from .serializers import CheckoutSerializer, OrderSerializer
from .services import OrderError, cancel_by_customer, place_order


class OrderPagination(PageNumberPagination):
    page_size = 5


class OrderListAPIView(generics.ListAPIView):
    pagination_class = OrderPagination
    permission_classes = [IsAuthenticated]
    serializer_class = OrderSerializer

    def get_queryset(self):
        return Order.objects.filter(
            user=self.request.user,
        ).prefetch_related("items", "history")


class CheckoutAPIView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(request=CheckoutSerializer, responses={201: OrderSerializer})
    def post(self, request):
        serializer = CheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        cart = get_cart(request)

        try:
            order = place_order(
                user=request.user,
                cart=cart,
                **serializer.validated_data,
            )
        except OrderError as error:
            return Response(
                {"detail": str(error)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            OrderSerializer(order, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class OrderDetailAPIView(generics.RetrieveAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = OrderSerializer

    def get_queryset(self):
        return Order.objects.filter(
            user=self.request.user,
        ).prefetch_related("items", "history")


class OrderCancelAPIView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(request=None, responses=OrderSerializer)
    def post(self, request, pk):
        order = get_object_or_404(
            Order,
            pk=pk,
            user=request.user,
        )

        try:
            order = cancel_by_customer(
                order,
                request.user,
            )
        except OrderError as error:
            return Response(
                {"detail": str(error)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(OrderSerializer(order, context={"request": request}).data)


urlpatterns = [
    path("", OrderListAPIView.as_view(), name="api_orders"),
    path(
        "checkout/",
        CheckoutAPIView.as_view(),
        name="api_checkout",
    ),
    path(
        "<int:pk>/",
        OrderDetailAPIView.as_view(),
        name="api_order_detail",
    ),
    path(
        "<int:pk>/cancel/",
        OrderCancelAPIView.as_view(),
        name="api_order_cancel",
    ),
]
