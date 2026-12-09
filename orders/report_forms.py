from django import forms


class SalesReportForm(forms.Form):
    date_from = forms.DateField(
        label="Дата начала",
        widget=forms.DateInput(
            format="%Y-%m-%d",
            attrs={"type": "date"},
        ),
    )

    date_to = forms.DateField(
        label="Дата окончания",
        widget=forms.DateInput(
            format="%Y-%m-%d",
            attrs={"type": "date"},
        ),
    )

    def clean(self):
        cleaned_data = super().clean()

        date_from = cleaned_data.get("date_from")
        date_to = cleaned_data.get("date_to")

        if date_from and date_to and date_from > date_to:
            raise forms.ValidationError(
                "Дата начала не может быть позже даты окончания."
            )

        return cleaned_data
