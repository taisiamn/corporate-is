import sys

from .base import *

DEBUG = True

ALLOWED_HOSTS = [
    "localhost",
    "127.0.0.1",
    ".app.github.dev",
]

CSRF_TRUSTED_ORIGINS = [
    "https://*.app.github.dev",
    "https://localhost:8000",
]

TESTING = "test" in sys.argv

if not TESTING:
    INSTALLED_APPS = INSTALLED_APPS + [
        "debug_toolbar",
    ]

    MIDDLEWARE = [
        "debug_toolbar.middleware.DebugToolbarMiddleware",
    ] + MIDDLEWARE

    INTERNAL_IPS = [
        "127.0.0.1",
    ]

    DEBUG_TOOLBAR_CONFIG = {
        "SHOW_TOOLBAR_CALLBACK": lambda request: DEBUG,
    }

# Mailpit email settings

EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"
EMAIL_HOST = "mailpit"
EMAIL_PORT = 1025
EMAIL_USE_TLS = False
EMAIL_USE_SSL = False
EMAIL_TIMEOUT = 10
DEFAULT_FROM_EMAIL = "TechStore <shop@techstore.local>"


# CSRF and session settings
CSRF_USE_SESSIONS = False
CSRF_COOKIE_NAME = "techstore_csrftoken"
SESSION_COOKIE_NAME = "techstore_sessionid"

DEBUG_TOOLBAR_CONFIG = {
    "SHOW_TOOLBAR_CALLBACK": lambda request: False,
}


MIDDLEWARE = [
    "config.middleware.NoCacheMiddleware",
] + MIDDLEWARE
