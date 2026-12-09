# ---------- Общая основа ----------
FROM python:3.14-slim AS base

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

RUN groupadd --system app && \
    useradd --system --gid app --create-home app

# ---------- Окружение разработки ----------
FROM base AS dev

COPY requirements/ requirements/

RUN pip install -r requirements/dev.txt

COPY --chown=app:app . .

RUN mkdir -p /app/media && chown app:app /app/media

USER app

EXPOSE 8000

CMD ["python", "manage.py", "runserver", "0.0.0.0:8000"]

# ---------- Сборка зависимостей ----------
FROM base AS builder

RUN python -m venv /opt/venv

ENV PATH="/opt/venv/bin:$PATH"

COPY requirements/ requirements/

RUN pip install -r requirements/base.txt

# ---------- Production ----------
FROM base AS prod

ENV PATH="/opt/venv/bin:$PATH" \
    DJANGO_SETTINGS_MODULE=config.settings.prod

COPY --from=builder /opt/venv /opt/venv

COPY --chown=app:app . .

RUN mkdir -p staticfiles media && \
    chown app:app staticfiles media

USER app

EXPOSE 8000

ENTRYPOINT ["/app/docker/entrypoint.sh"]

CMD ["gunicorn", "config.wsgi:application", "-c", "docker/gunicorn.conf.py"]
