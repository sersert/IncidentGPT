# IncidentGPT

[English README](README.md) · [Документация](https://sersert.github.io/IncidentGPT/#/ru) · [Инструкции для дежурного](website/docs/ru/runbooks.md)

IncidentGPT получает алерты от Alertmanager, добавляет метрики Prometheus и события Kubernetes. Дежурный видит исходный алерт в Telegram, а в карточке инцидента может сопоставить несколько срабатываний и проверить предположение модели о причине сбоя.

![Три алерта платёжного сервиса, их разбор и проверка потребления памяти](website/public/images/incident.webp)

## Попробовать интерфейс локально

Из корня репозитория запустите UI, backend и отдельный Redis. Для этой проверки не нужны кластер и ключ провайдера.

```bash
docker compose -p incidentgpt-login-preview -f deploy/login-preview.compose.yaml up -d --build
```

Откройте [127.0.0.1:8186](http://127.0.0.1:8186). На локальном стенде логин `preview-operator`, пароль `preview-only-password`. Очередь сначала пуста. [Как проверить вход и остановить стенд](website/docs/ru/quickstart.md).

## Настроить Telegram и установить в Kubernetes

1. [Создайте бота и тестовый канал](docs/telegram-setup.ru.md). Добавьте бота в администраторы канала, разрешите публикацию и привяжите группу для обсуждения. Сохраните ID канала и группы.
2. Выберите вариант установки. [Генератор Helm](https://sersert.github.io/IncidentGPT/#/ru/configuration?s=generator) использует готовые образы `0.2.0` с Basic Auth. Для входа через форму и настраиваемого DNS [соберите образы из исходников](website/docs/ru/installation.md).
3. Создайте Kubernetes Secret по инструкции установки. В values укажите имена через `existingSecret`, адрес Prometheus и ID чатов. Разверните чарт и проверьте вход.
4. [Отправьте тестовый алерт](website/docs/ru/examples.md). Проверьте сообщение в Telegram и карточку инцидента. Внешний провайдер может списать деньги за запрос к модели.

## Что получает модель

![Санитайзер заменяет пароль, скрывает часть почтового адреса и IP и сохраняет описание ошибки](website/public/images/sanitizer.svg)

[Проверить свой JSON в браузере](https://sersert.github.io/IncidentGPT/#/ru/sanitizer?s=playground) · [Как устроен санитайзер](website/docs/ru/sanitizer.md)

## Основные настройки

| Переменная | По умолчанию в Helm-чарте | Что меняет |
| --- | --- | --- |
| `CLUSTER_NAME` | `my-cluster` | Имя кластера в контексте алерта |
| `CORR_SETTLE` | `40s` | Сколько ждать с первого алерта до отправки группы |
| `CORR_WINDOW` | `10m` | Срок хранения группы в Redis |
| `REDIS_ADDR` | `incidentgpt-redis:6379` | Адрес Redis для enricher и backend |
| `OPENROUTER_MAX_TOKENS` | `2000` | Лимит токенов ответа модели |

[Все настройки](https://sersert.github.io/IncidentGPT/#/ru/configuration) · [Примеры Helm](website/docs/ru/cookbook.md) · [Подключение логов](website/docs/ru/logs.md) · [Если что-то не работает](website/docs/ru/troubleshooting.md) · [Лицензия MIT](LICENSE)
