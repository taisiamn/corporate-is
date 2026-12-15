from django.shortcuts import get_object_or_404
from django.urls import path
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Order
from .permissions import IsManager
from .serializers import (
    ManagerOrderSerializer,
    OrderChangeStatusSerializer,
)
from .services import OrderError, change_status


@extend_schema(
    parameters=[OpenApiParameter(name="status", type=str, enum=Order.Status.values)]
)
class ManagerOrderListAPIView(generics.ListAPIView):
    permission_classes = [IsManager]
    serializer_class = ManagerOrderSerializer

    def get_queryset(self):
        queryset = (
            Order.objects.select_related(
                "user",
            )
            .prefetch_related(
                "items",
                "history",
            )
            .order_by("-created_at", "-pk")
        )

        order_status = self.request.query_params.get("status")

        if order_status in Order.Status.values:
            queryset = queryset.filter(status=order_status)

        return queryset


class ManagerOrderDetailAPIView(generics.RetrieveAPIView):
    permission_classes = [IsManager]
    serializer_class = ManagerOrderSerializer

    queryset = Order.objects.select_related(
        "user",
    ).prefetch_related(
        "items",
        "history",
    )


class ManagerOrderStatusAPIView(APIView):
    permission_classes = [IsManager]

    @extend_schema(
        request=OrderChangeStatusSerializer,
        responses=ManagerOrderSerializer,
    )
    def post(self, request, pk):
        order = get_object_or_404(Order, pk=pk)

        serializer = OrderChangeStatusSerializer(
            data=request.data,
        )
        serializer.is_valid(raise_exception=True)

        try:
            change_status(
                order,
                serializer.validated_data["status"],
                by=request.user,
                comment=serializer.validated_data["comment"],
            )
        except OrderError as error:
            return Response(
                {"detail": str(error)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        order.refresh_from_db()

        return Response(
            ManagerOrderSerializer(order, context={"request": request}).data,
        )


urlpatterns = [
    path(
        "",
        ManagerOrderListAPIView.as_view(),
        name="api_manager_orders",
    ),
    path(
        "<int:pk>/",
        ManagerOrderDetailAPIView.as_view(),
        name="api_manager_order_detail",
    ),
    path(
        "<int:pk>/status/",
        ManagerOrderStatusAPIView.as_view(),
        name="api_manager_order_status",
    ),
]
