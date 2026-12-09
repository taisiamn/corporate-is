from django.db import connection
from django.http import JsonResponse

from config import __version__


def healthz(request):
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
    except Exception:
        return JsonResponse(
            {
                "status": "error",
                "database": "unavailable",
                "version": __version__,
            },
            status=503,
        )

    return JsonResponse(
        {
            "status": "ok",
            "database": "ok",
            "version": __version__,
        }
    )
