"""Django settings. Everything that varies by environment comes from .env."""
from datetime import timedelta
from pathlib import Path

import environ
from botocore.config import Config

BASE_DIR = Path(__file__).resolve().parent.parent

env = environ.Env()
environ.Env.read_env(BASE_DIR / ".env")

DEBUG = env.bool("DEBUG", default=False)
SECRET_KEY = env.str("SECRET_KEY", default="")
if not SECRET_KEY:
    raise environ.ImproperlyConfigured(
        "SECRET_KEY is not set. Copy backend/.env.example to backend/.env and set it."
    )
ALLOWED_HOSTS = env.list("ALLOWED_HOSTS", default=[])

# Render sets this name on its servers. HOSTED turns on everything the public site needs.
# See documentation/hosting.md.
RENDER_HOSTNAME = env.str("RENDER_EXTERNAL_HOSTNAME", default="")
HOSTED = bool(RENDER_HOSTNAME)
if HOSTED:
    if DEBUG:
        raise environ.ImproperlyConfigured("DEBUG must not be on for the public site.")
    ALLOWED_HOSTS.append(RENDER_HOSTNAME)
    # Render ends HTTPS in front of the app and passes the original scheme in this header.
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SECURE_HSTS_SECONDS = 365 * 24 * 60 * 60

# Django admin has no login limit, so it stays off the public site.
DJANGO_ADMIN_ENABLED = not HOSTED

# The header in which a trusted proxy puts the visitor's address, for limits per IP.
# Cloudflare, in front of Render, always overwrites this one, so visitors cannot fake it.
CLIENT_IP_HEADER = "HTTP_CF_CONNECTING_IP" if HOSTED else ""

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "corsheaders",
    "rest_framework",
    "rest_framework_simplejwt.token_blacklist",
    "apps.common",
    "apps.accounts",
    "apps.profiles",
    "apps.health_records",
    "apps.incidents",
    "apps.doctors",
    "apps.consultations",
    "apps.reminders",
    "apps.reports",
    "apps.administration",
    "apps.consents",
    "apps.conversations",
    "apps.knowledge",
]

MIDDLEWARE = [
    "apps.common.middleware.ClientAddressMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.locale.LocaleMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

DATABASES = {"default": env.db("DATABASE_URL")}
if HOSTED:
    # Connecting to Supabase takes several round trips, so each server thread keeps its connection.
    DATABASES["default"].update(CONN_MAX_AGE=300, CONN_HEALTH_CHECKS=True)
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

AUTH_USER_MODEL = "accounts.User"
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": f"django.contrib.auth.password_validation.{name}"}
    for name in (
        "UserAttributeSimilarityValidator",
        "MinimumLengthValidator",
        "CommonPasswordValidator",
        "NumericPasswordValidator",
    )
]

# The frontend asks for its own language with the Accept-Language header.
LANGUAGE_CODE = "en"
LANGUAGES = [("en", "English"), ("bn", "Bangla")]
LOCALE_PATHS = [BASE_DIR / "locale"]
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

# Uploaded medical reports. There is no MEDIA_URL on purpose: files are private and
# only leave through an endpoint that checks who owns them.
MEDIA_ROOT = env.str("PRIVATE_FILES_DIR", default=str(BASE_DIR / "private_files"))
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
}

# With these set, files go to a private Supabase Storage bucket instead of the folder.
S3_ENDPOINT = env.str("SUPABASE_S3_ENDPOINT", default="")
if S3_ENDPOINT:
    STORAGES["default"] = {
        "BACKEND": "storages.backends.s3.S3Storage",
        "OPTIONS": {
            "endpoint_url": S3_ENDPOINT,
            "region_name": env.str("SUPABASE_S3_REGION"),
            "access_key": env.str("SUPABASE_S3_ACCESS_KEY_ID"),
            "secret_key": env.str("SUPABASE_S3_SECRET_ACCESS_KEY"),
            "bucket_name": env.str("SUPABASE_S3_BUCKET", default="medical-reports"),
            "client_config": Config(
                signature_version="s3v4",
                s3={"addressing_style": "path"},
                # Supabase does not support the checksums that newer clients add.
                request_checksum_calculation="when_required",
                response_checksum_validation="when_required",
                connect_timeout=5,
                read_timeout=30,
            ),
        },
    }
elif HOSTED:
    raise environ.ImproperlyConfigured(
        "SUPABASE_S3_ENDPOINT is not set. The server's own disk is wiped at every restart, "
        "so uploaded reports would be lost."
    )

REST_FRAMEWORK = {
    # Every endpoint requires a signed-in user unless a view opts out.
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_PARSER_CLASSES": ["rest_framework.parsers.JSONParser"],
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 20,
    "DEFAULT_THROTTLE_CLASSES": ["rest_framework.throttling.ScopedRateThrottle"],
    "DEFAULT_THROTTLE_RATES": {
        "credentials": "10/min",  # anything that checks a password, per client IP or user
        "password_reset": "5/hour",  # reset emails, per client IP
        "uploads": "60/hour",  # reports and medical documents, per user
        "ai_chat": "60/hour",  # messages sent to the AI, per user
        "session": "60/min",  # refresh and logout, per client IP
    },
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=15),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=1 if HOSTED else 7),
}

# Browsers such as Safari block cookies from another site. The public frontend and backend are on
# different sites, so there the refresh token travels in the request and response bodies instead.
CROSS_SITE_SESSIONS = HOSTED

# Otherwise it lives only in this HttpOnly cookie, so page scripts cannot read it.
REFRESH_COOKIE_NAME = "sb_refresh"
REFRESH_COOKIE_PATH = "/api/auth/"
FRONTEND_ORIGINS = env.list("FRONTEND_ORIGINS", default=[])

# Lets pages on those origins, and no others, read the API's answers. No cookies are allowed.
CORS_ALLOWED_ORIGINS = FRONTEND_ORIGINS
CORS_URLS_REGEX = r"^/api/"

# Address used for links in emails.
FRONTEND_URL = env.str("FRONTEND_URL", default=(FRONTEND_ORIGINS or [""])[0]).rstrip("/")
PASSWORD_RESET_TIMEOUT = 60 * 60  # one hour, in seconds

# By default, emails are printed in the backend's terminal instead of being sent.
vars().update(env.email("EMAIL_URL", default="consolemail://"))
DEFAULT_FROM_EMAIL = env.str("DEFAULT_FROM_EMAIL", default="SwasthoBondhu AI <noreply@localhost>")

# The AI assistant. Without a key, the rest of the app and the warning-sign check still work.
LLM_PROVIDER = env.str("LLM_PROVIDER", default="gemini")
LLM_API_KEY = env.str("LLM_API_KEY", default="").strip()
LLM_MODEL = env.str("LLM_MODEL", default="").strip()
# Used when LLM_MODEL is busy or too slow. Leave empty for none.
LLM_FALLBACK_MODEL = env.str("LLM_FALLBACK_MODEL", default="").strip()

# Medical documents. The embedding model turns text into numbers for search by meaning.
EMBEDDING_PROVIDER = env.str("EMBEDDING_PROVIDER", default="gemini")
EMBEDDING_API_KEY = env.str("EMBEDDING_API_KEY", default="").strip() or LLM_API_KEY
EMBEDDING_MODEL = env.str("EMBEDDING_MODEL", default="gemini-embedding-2").strip()
# The size and overlap of new documents' passages, in words.
RAG_CHUNK_WORDS = env.int("RAG_CHUNK_WORDS", default=400)
RAG_CHUNK_OVERLAP_WORDS = env.int("RAG_CHUNK_OVERLAP_WORDS", default=60)
RAG_TOP_K = env.int("RAG_TOP_K", default=5)  # passages for each search
if not 0 <= RAG_CHUNK_OVERLAP_WORDS <= RAG_CHUNK_WORDS // 2:
    raise environ.ImproperlyConfigured(
        "RAG_CHUNK_OVERLAP_WORDS must be at most half of RAG_CHUNK_WORDS."
    )

# Cookies travel over HTTPS only, except in local development.
REFRESH_COOKIE_SECURE = not DEBUG
SESSION_COOKIE_SECURE = not DEBUG
CSRF_COOKIE_SECURE = not DEBUG
