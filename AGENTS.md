# TechStore — инструкции для AI-ассистентов

## Технологии

- Backend: Django, Django REST Framework, PostgreSQL.
- Frontend: React, TypeScript, Vite.
- API: OpenAPI, drf-spectacular, openapi-fetch.
- Серверные данные: TanStack Query.
- Маршрутизация: React Router Data Mode.
- Инфраструктура: Docker Compose, Gunicorn, Nginx.

## Правила разработки

- Использовать сгенерированные типы OpenAPI.
- Не использовать any без обоснования.
- Не дублировать серверные данные в локальном состоянии.
- Хранить параметры каталога в URL.
- Использовать loaders для предварительной загрузки данных.
- Предусматривать состояния загрузки, ошибок и пустых результатов.
- Добавлять тесты для новой функциональности.
- Не изменять существующую бизнес-логику без необходимости.
- Не отключать проверки безопасности.
- Не сохранять секреты и пароли в Git.

## Проверки frontend

    cd frontend
    npm run typecheck
    npm run lint
    npm test
    npm run build

## Проверки backend

    docker compose exec web python manage.py check
    docker compose exec web python manage.py test --settings=config.settings.test
    docker compose exec web ruff check . --no-cache
    docker compose exec web ruff format --check . --no-cache

## OpenAPI

    docker compose exec web python manage.py spectacular --validate --fail-on-warn --file /tmp/schema.yaml

## Генерация типов

    cd frontend
    npm run api:types

## Git

- Работать в feature-ветках.
- Создавать Pull Request в develop.
- Не выполнять прямые изменения в main.
- Не обходить проверки pre-commit.
- Обновлять README и CHANGELOG.
- Не добавлять node_modules, dist и файлы окружения.
- Не удалять Docker volumes с пользовательскими данными.
