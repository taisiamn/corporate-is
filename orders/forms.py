from django import forms

from .models import Order
from .validators import normalize_phone


class CheckoutForm(forms.Form):
    full_name = forms.CharField(
        label="ФИО получателя",
        max_length=200,
    )

    phone = forms.CharField(
        label="Телефон",
        max_length=20,
    )

    email = forms.EmailField(
        label="Электронная почта",
    )

    delivery_method = forms.ChoiceField(
        label="Способ доставки",
        choices=Order.Delivery.choices,
    )

    address = forms.CharField(
        label="Адрес доставки",
        max_length=300,
        required=False,
    )

    promo_code = forms.CharField(
        label="Промокод",
        max_length=30,
        required=False,
    )

    comment = forms.CharField(
        label="Комментарий к заказу",
        widget=forms.Textarea(attrs={"rows": 3}),
        required=False,
    )

    def clean_phone(self):
        return normalize_phone(self.cleaned_data["phone"])

    def clean(self):
        cleaned_data = super().clean()

        if cleaned_data.get(
            "delivery_method"
        ) == Order.Delivery.COURIER and not cleaned_data.get("address"):
            self.add_error(
                "address",
                "Укажите адрес доставки.",
            )

        return cleaned_data
