import csv
from datetime import timedelta

from django.contrib.auth.decorators import login_required, permission_required
from django.http import HttpResponse
from django.shortcuts import render
from django.utils import timezone
from django.views.decorators.http import require_GET

from .report_forms import SalesReportForm
from .report_services import build_sales_report


def get_report_form(request):
    today = timezone.localdate()

    data = (
        request.GET
        if ("date_from" in request.GET or "date_to" in request.GET)
        else {
            "date_from": today - timedelta(days=29),
            "date_to": today,
        }
    )

    return SalesReportForm(data)


def safe_csv_text(value):
    value = str(value)

    if value.lstrip().startswith(("=", "+", "-", "@")):
        return "'" + value

    return value


@login_required
@permission_required("orders.view_order", raise_exception=True)
@require_GET
def sales_report(request):
    form = get_report_form(request)
    report = None

    if form.is_valid():
        report = build_sales_report(
            form.cleaned_data["date_from"],
            form.cleaned_data["date_to"],
        )

    return render(
        request,
        "orders/sales_report.html",
        {
            "form": form,
            "report": report,
        },
    )


@login_required
@permission_required("orders.view_order", raise_exception=True)
@require_GET
def sales_report_csv(request):
    form = get_report_form(request)

    if not form.is_valid():
        return HttpResponse(
            "Некорректный период отчёта.",
            status=400,
        )

    date_from = form.cleaned_data["date_from"]
    date_to = form.cleaned_data["date_to"]

    report = build_sales_report(date_from, date_to)

    response = HttpResponse(
        content_type="text/csv; charset=utf-8",
    )

    response["Content-Disposition"] = (
        f'attachment; filename="sales_{date_from}_{date_to}.csv"'
    )

    response.write("\ufeff")

    writer = csv.writer(response, delimiter=";")

    writer.writerow(["Отчёт продаж TechStore"])
    writer.writerow(["Период", date_from, date_to])
    writer.writerow([])

    writer.writerow(["Показатель", "Значение"])
    writer.writerow(["Всего заказов", report["total_orders"]])
    writer.writerow(["Неотменённые", report["active_orders"]])
    writer.writerow(["Отменённые", report["cancelled_orders"]])
    writer.writerow(["Выручка", report["revenue"]])
    writer.writerow(["Средний чек", f"{report['average_check']:.2f}"])

    writer.writerow([])
    writer.writerow(["Топ-10 по количеству"])
    writer.writerow(["Товар", "Количество", "Сумма продаж"])

    for row in report["top_quantity"]:
        writer.writerow(
            [
                safe_csv_text(row["product__name"]),
                row["sold_quantity"],
                row["revenue"],
            ]
        )

    writer.writerow([])
    writer.writerow(["Топ-10 по выручке"])
    writer.writerow(["Товар", "Количество", "Сумма продаж"])

    for row in report["top_revenue"]:
        writer.writerow(
            [
                safe_csv_text(row["product__name"]),
                row["sold_quantity"],
                row["revenue"],
            ]
        )

    writer.writerow([])
    writer.writerow(["Статус", "Количество"])

    for row in report["status_stats"]:
        writer.writerow([row["label"], row["count"]])

    writer.writerow([])
    writer.writerow(["Способ доставки", "Количество"])

    for row in report["delivery_stats"]:
        writer.writerow([row["label"], row["count"]])

    writer.writerow([])
    writer.writerow(["Дата", "Заказы", "Выручка"])

    for row in report["daily_stats"]:
        writer.writerow(
            [
                row["day"].date(),
                row["count"],
                row["revenue"],
            ]
        )

    return response
