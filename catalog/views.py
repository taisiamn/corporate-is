from decimal import Decimal, InvalidOperation

from django.contrib import messages
from django.db import IntegrityError, transaction
from django.db.models import F
from django.shortcuts import get_object_or_404, redirect, render

from .forms import ReviewForm
from .models import Category, Product, Review


def product_list(request):
    categories = Category.objects.all()

    products = Product.objects.active().select_related("category").with_rating()

    query = request.GET.get("q", "").strip()
    category_slug = request.GET.get("category", "")
    min_price = request.GET.get("min_price", "")
    max_price = request.GET.get("max_price", "")
    in_stock = request.GET.get("in_stock", "")
    sort = request.GET.get("sort", "")

    selected_category = None
    suggestion = None

    # Category filter
    if category_slug:
        selected_category = get_object_or_404(
            Category,
            slug=category_slug,
        )

        products = products.filter(
            category_id__in=selected_category.get_descendant_ids()
        )

    # Minimum price
    if min_price:
        try:
            value = Decimal(min_price)

            if value.is_finite() and value >= 0:
                products = products.filter(price__gte=value)

        except InvalidOperation:
            pass

    # Maximum price
    if max_price:
        try:
            value = Decimal(max_price)

            if value.is_finite() and value >= 0:
                products = products.filter(price__lte=value)

        except InvalidOperation:
            pass

    # Availability filter
    if in_stock == "1":
        products = products.filter(stock__gt=0)

    # Full-text search
    if query:
        search_results = products.search(query)

        if search_results.exists():
            products = search_results

        else:
            similar_products = products.similar_to(query)

            first_match = similar_products.first()

            if first_match:
                suggestion = first_match.name

            products = similar_products

    # Sorting
    sort_options = {
        "price_asc": "price",
        "price_desc": "-price",
        "name": "name",
        "newest": "-created_at",
        "rating": F("rating").desc(nulls_last=True),
    }

    if sort in sort_options:
        products = products.order_by(
            sort_options[sort],
            "pk",
        )

    context = {
        "categories": categories,
        "products": products,
        "selected_category": selected_category,
        "query": query,
        "suggestion": suggestion,
        "min_price": min_price,
        "max_price": max_price,
        "in_stock": in_stock,
        "sort": sort,
    }

    return render(
        request,
        "catalog/product_list.html",
        context,
    )


def product_detail(request, slug):
    product = get_object_or_404(
        Product.objects.active().select_related("category").with_rating(),
        slug=slug,
    )

    reviews = product.reviews.filter(is_published=True).select_related("author")

    has_review = False

    if request.user.is_authenticated:
        has_review = Review.objects.filter(
            product=product,
            author=request.user,
        ).exists()

    form = ReviewForm()

    # Submit review
    if request.method == "POST":
        if not request.user.is_authenticated:
            messages.error(
                request,
                "Войдите в аккаунт, чтобы оставить отзыв.",
            )

            return redirect(
                "catalog:product_detail",
                slug=product.slug,
            )

        if has_review:
            messages.warning(
                request,
                "Вы уже оставили отзыв об этом товаре.",
            )

            return redirect(
                "catalog:product_detail",
                slug=product.slug,
            )

        form = ReviewForm(request.POST)

        if form.is_valid():
            review = form.save(commit=False)
            review.product = product
            review.author = request.user

            try:
                with transaction.atomic():
                    review.save()

            except IntegrityError:
                messages.error(
                    request,
                    "Не удалось сохранить отзыв. Возможно, он уже существует.",
                )

            else:
                messages.success(
                    request,
                    "Спасибо! Ваш отзыв успешно добавлен.",
                )

            return redirect(
                "catalog:product_detail",
                slug=product.slug,
            )

    context = {
        "product": product,
        "reviews": reviews,
        "form": form,
        "has_review": has_review,
    }

    return render(
        request,
        "catalog/product_detail.html",
        context,
    )
