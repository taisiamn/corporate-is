from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from catalog.models import Category, Product

from .models import WishlistItem


class WishlistTests(TestCase):
    def setUp(self):
        User = get_user_model()

        self.user = User.objects.create_user(
            username="wishlist_customer",
            password="TestPassword123!",
        )

        self.other_user = User.objects.create_user(
            username="other_customer",
            password="TestPassword123!",
        )

        self.category = Category.objects.create(
            name="Electronics",
            slug="electronics-test",
        )

        self.product = Product.objects.create(
            category=self.category,
            name="Test Laptop",
            slug="test-wishlist-laptop",
            sku="WL-001",
            price=50000,
            stock=5,
            is_active=True,
        )

        self.client.force_login(self.user)

        self.api = APIClient()
        self.api.force_authenticate(user=self.user)

        self.api_url = "/api/wishlist/"

    def test_add_product(self):
        response = self.client.post(
            reverse("wishlist:add", args=[self.product.pk]),
        )

        self.assertRedirects(
            response,
            reverse("wishlist:list"),
        )

        self.assertTrue(
            WishlistItem.objects.filter(
                user=self.user,
                product=self.product,
            ).exists()
        )

    def test_duplicate_product(self):
        url = reverse(
            "wishlist:add",
            args=[self.product.pk],
        )

        self.client.post(url)
        self.client.post(url)

        self.assertEqual(
            WishlistItem.objects.filter(
                user=self.user,
                product=self.product,
            ).count(),
            1,
        )

    def test_remove_product(self):
        WishlistItem.objects.create(
            user=self.user,
            product=self.product,
        )

        response = self.client.post(
            reverse("wishlist:remove", args=[self.product.pk]),
        )

        self.assertRedirects(
            response,
            reverse("wishlist:list"),
        )

        self.assertFalse(WishlistItem.objects.exists())

    def test_guest_redirect(self):
        self.client.logout()

        response = self.client.post(
            reverse("wishlist:add", args=[self.product.pk]),
        )

        self.assertEqual(response.status_code, 302)
        self.assertIn("/accounts/login/", response.url)
        self.assertFalse(WishlistItem.objects.exists())

    def test_inactive_product_display(self):
        WishlistItem.objects.create(
            user=self.user,
            product=self.product,
        )

        self.product.is_active = False
        self.product.save(update_fields=["is_active"])

        response = self.client.get(
            reverse("wishlist:list"),
        )

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Нет в продаже")

    def test_other_user_wishlist_hidden(self):
        item = WishlistItem.objects.create(
            user=self.other_user,
            product=self.product,
        )

        response = self.client.get(
            reverse("wishlist:list"),
        )

        self.assertEqual(response.status_code, 200)
        self.assertNotContains(response, self.product.name)

        response = self.client.post(
            reverse("wishlist:remove", args=[self.product.pk]),
        )

        self.assertEqual(response.status_code, 404)
        self.assertTrue(WishlistItem.objects.filter(pk=item.pk).exists())

    def test_api_add(self):
        response = self.api.post(
            self.api_url,
            {"product_id": self.product.pk},
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(
            response.data["product_id"],
            self.product.pk,
        )

    def test_api_duplicate(self):
        data = {"product_id": self.product.pk}

        self.api.post(self.api_url, data, format="json")

        response = self.api.post(
            self.api_url,
            data,
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(WishlistItem.objects.count(), 1)

    def test_api_list(self):
        WishlistItem.objects.create(
            user=self.user,
            product=self.product,
        )

        WishlistItem.objects.create(
            user=self.other_user,
            product=self.product,
        )

        response = self.api.get(self.api_url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(
            response.data[0]["product_id"],
            self.product.pk,
        )

    def test_api_delete(self):
        WishlistItem.objects.create(
            user=self.user,
            product=self.product,
        )

        response = self.api.delete(
            self.api_url,
            {"product_id": self.product.pk},
            format="json",
        )

        self.assertEqual(response.status_code, 204)
        self.assertFalse(WishlistItem.objects.exists())

    def test_api_cannot_delete_other_user_item(self):
        item = WishlistItem.objects.create(
            user=self.other_user,
            product=self.product,
        )

        response = self.api.delete(
            self.api_url,
            {"product_id": self.product.pk},
            format="json",
        )

        self.assertEqual(response.status_code, 404)
        self.assertTrue(WishlistItem.objects.filter(pk=item.pk).exists())

    def test_api_guest_denied(self):
        self.api.force_authenticate(user=None)

        response = self.api.get(self.api_url)

        self.assertEqual(response.status_code, 401)
