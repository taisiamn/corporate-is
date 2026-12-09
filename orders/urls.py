from django.urls import path

from . import manager_views, report_views, views

app_name = "orders"

urlpatterns = [
    path(
        "manager/report/",
        report_views.sales_report,
        name="sales_report",
    ),
    path(
        "manager/report/csv/",
        report_views.sales_report_csv,
        name="sales_report_csv",
    ),
    path("", views.order_list, name="list"),
    path("checkout/", views.checkout, name="checkout"),
    path("<int:pk>/", views.order_detail, name="detail"),
    path("<int:pk>/cancel/", views.order_cancel, name="cancel"),
    path(
        "manager/",
        manager_views.manager_list,
        name="manager_list",
    ),
    path(
        "manager/<int:pk>/",
        manager_views.manager_detail,
        name="manager_detail",
    ),
    path(
        "manager/<int:pk>/status/",
        manager_views.manager_change_status,
        name="manager_change_status",
    ),
]
