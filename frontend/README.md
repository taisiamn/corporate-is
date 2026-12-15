# TechStore Frontend

Клиентская часть корпоративной информационной системы
TechStore на React и TypeScript.

## Структура проекта

- src/api — типизированный API-клиент, схема OpenAPI и запросы.
- src/components — переиспользуемые компоненты интерфейса.
- src/pages — страницы приложения.
- src/hooks — пользовательские React-хуки.
- src/lib — вспомогательные функции.
- src/test — настройки тестирования и моки API.

## Установка зависимостей

    npm ci

## Запуск

    npm run dev

Для работы приложения необходим запущенный Django REST API.
При использовании Docker Compose проксирование API
настраивается автоматически.

## Генерация типов API

    npm run api:types

## Проверка качества кода

    npm run typecheck
    npm run lint

## Тестирование

    npm test

Реализовано 74 автоматических теста в 15 тестовых файлах.

## Сборка

    npm run build

Результат сборки сохраняется в директории dist.

---

## Авторизация и заказы (ЛР №9)

- src/auth — JWT-авторизация и защита маршрутов.
- src/cart — гостевая и серверная корзины.
- src/orders — API заказов.
- src/schemas — схемы валидации Zod.
- e2e — сценарии Playwright.

## E2E-тестирование

    npx playwright install chromium
    npm run test:e2e

Необходимо установить переменные окружения
E2E_CUSTOMER_PASSWORD и E2E_MANAGER_PASSWORD.

Результаты: 74 теста Vitest и 3 сценария Playwright.

Страницы менеджера загружаются лениво.
