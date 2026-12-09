FROM python:3.14-slim

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

RUN groupadd --system app && \
    useradd --system --gid app --create-home app

COPY requirements/ requirements/

RUN pip install --no-cache-dir -r requirements/dev.txt

COPY --chown=app:app . .

RUN mkdir -p /app/media && chown app:app /app/media

USER app

EXPOSE 8000

CMD ["python", "manage.py", "runserver", "0.0.0.0:8000"]