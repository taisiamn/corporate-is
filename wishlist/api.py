from django.urls import path
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import (
    WishlistItemSerializer,
    WishlistProductSerializer,
)
from .services import (
    add_to_wishlist,
    get_wishlist,
    remove_from_wishlist,
)


class WishlistAPIView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses=WishlistItemSerializer(many=True))
    def get(self, request):
        items = get_wishlist(request.user)
        return Response(
            WishlistItemSerializer(items, many=True).data,
        )

    @extend_schema(
        request=WishlistProductSerializer,
        responses={200: WishlistItemSerializer, 201: WishlistItemSerializer},
    )
    def post(self, request):
        serializer = WishlistProductSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        item, created = add_to_wishlist(
            request.user,
            serializer.validated_data["product_id"],
        )

        return Response(
            WishlistItemSerializer(item).data,
            status=(status.HTTP_201_CREATED if created else status.HTTP_200_OK),
        )

    @extend_schema(request=WishlistProductSerializer, responses={204: None})
    def delete(self, request):
        serializer = WishlistProductSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        remove_from_wishlist(
            request.user,
            serializer.validated_data["product_id"],
        )

        return Response(status=status.HTTP_204_NO_CONTENT)


urlpatterns = [
    path("", WishlistAPIView.as_view(), name="wishlist-api"),
]
