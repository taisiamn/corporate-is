from django import forms

from .models import Review


class ReviewForm(forms.ModelForm):
    rating = forms.TypedChoiceField(
        label="Оценка",
        choices=[
            (5, "★★★★★ — Отлично"),
            (4, "★★★★☆ — Хорошо"),
            (3, "★★★☆☆ — Нормально"),
            (2, "★★☆☆☆ — Плохо"),
            (1, "★☆☆☆☆ — Очень плохо"),
        ],
        coerce=int,
        initial=5,
    )

    class Meta:
        model = Review
        fields = ["rating", "text"]

        labels = {
            "text": "Ваш отзыв",
        }

        widgets = {
            "text": forms.Textarea(
                attrs={
                    "rows": 5,
                    "placeholder": "Расскажите о вашем опыте использования товара...",
                    "class": "review-textarea",
                }
            ),
        }

    def clean_text(self):
        text = self.cleaned_data["text"].strip()

        if not text:
            raise forms.ValidationError("Введите текст отзыва.")

        return text
