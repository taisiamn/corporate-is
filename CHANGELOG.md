# Changelog

История изменений проекта TechStore.

## [Unreleased]

### Added

- Production-окружение Docker Compose.
- Multi-stage Dockerfile.
- Gunicorn и Nginx.
- HTTPS с SSL-сертификатом.
- Healthcheck с проверкой базы данных и версии приложения.
- Отдельный сервис миграций.
- Отдельные настройки автоматического тестирования.
- Команда setup_groups.
- Production Mailpit.

### Changed

- Разделены DEV и Production.
- Усилены настройки безопасности Django.
- Настроена раздача статических файлов и фотографий.
- Разделены cookies DEV и Production.

### Fixed

- Добавлен запрет кэширования HTML-страниц
  для предотвращения проблем с устаревшими CSRF-токенами.

### Tested

- 76 автоматических тестов.
- Оформление заказа через HTTPS.
- Отправка уведомлений.
- Управление заказами менеджером.
- Проверка безопасности Production.
