# Локальный запуск

Откройте веб-интерфейс без кластера и ключей модели. Понадобятся Git, Docker с Compose и свободный порт 8186.

## Запустите стенд <!-- start -->

```bash
git clone https://github.com/sersert/IncidentGPT.git
cd IncidentGPT
docker compose -p incidentgpt-login-preview -f deploy/login-preview.compose.yaml up -d --build
```

Compose соберёт интерфейс и backend, затем запустит их вместе с Redis. Стенд доступен только с вашего компьютера. Подключений к Alertmanager, Telegram и модели здесь нет.

## Войдите в интерфейс <!-- login -->

Откройте [http://127.0.0.1:8186](http://127.0.0.1:8186). Введите логин `preview-operator` и пароль `preview-only-password`. Эти данные подходят только для локального стенда.

Если основной язык браузера — русский, страница входа откроется на русском, иначе — на английском. Выберите **RU** или **EN** вверху страницы, чтобы запомнить другой язык.

При первом входе очередь пуста. Откройте «Инциденты» по адресу `/incidents` или «Руководство» по адресу `/help`.

## Проверьте сеанс <!-- verify -->

Если установлен Python 3, запустите проверку из корня репозитория.

```bash
python3 deploy/check-browser-session.py
```

В конце появится `PASS`. Скрипт проверяет, что без входа API закрыт, после входа доступна сводка, а при выходе сеанс завершается.

## Остановите стенд <!-- stop -->

```bash
docker compose -p incidentgpt-login-preview -f deploy/login-preview.compose.yaml down
```

Том Redis сохранится до следующего запуска. Чтобы принять алерт от Alertmanager, [установите компоненты в Kubernetes](installation.md).
