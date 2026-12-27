# Диагностика

Начните с первого шага, на котором возникла ошибка. Команды рассчитаны на пространство имён incidentgpt. Перед публикацией логов удалите из них конфиденциальные данные.

## Под не запускается <!-- pods -->

```bash
kubectl -n incidentgpt get pods,pvc
kubectl -n incidentgpt get events --sort-by=.lastTimestamp
```

При `ImagePullBackOff` проверьте тег образа, архитектуру узла и доступ к реестру. Если Redis ждёт том, проверьте StorageClass по умолчанию и свободное место.

## При входе приходит 401 или 403 <!-- access -->

В режиме сессий запрос `/api/v1/auth/session` до входа возвращает 401. Если ошибка остаётся, проверьте поля `username` и `password` в Secret для backend. Для входа через форму нужны и `authMode: session`, и `browserSessions.enabled: true`. За пределами локального стенда для защищённой cookie нужен HTTPS.

При 403 проверьте Origin запроса и Host на прокси. Пользователь с правами просмотра может читать инциденты, но не может назначать исполнителя или закрывать инцидент.

## Сводка возвращает 502 <!-- gateway -->

```bash
kubectl -n incidentgpt get service,endpoints incidentgpt-backend
kubectl -n incidentgpt logs deploy/incidentgpt-ui --tail=40
```

```bash
kubectl -n kube-system get service kube-dns
```

Сравните IP сервиса DNS с `incidentgpt-ui.dnsResolver`. Проверьте, что `backendURL` указывает на нужное пространство имён и порт 8080. Если список адресов пуст, проверьте готовность подов backend.

## Алерт не приходит из Alertmanager <!-- alertmanager -->

```bash
kubectl -n incidentgpt get service,endpoints incidentgpt-enricher
kubectl -n incidentgpt logs deploy/incidentgpt-enricher --tail=100
```

[Отправьте алерт напрямую](examples.md). Если он дошёл, проверьте селекторы PrometheusRule, выражение и время срабатывания. Затем проверьте получателя в Alertmanager, путь `/alert`, порт 9099 и NetworkPolicy для пространства имён отправителя.

## Нет метрик или событий пода <!-- enrichment -->

Проверьте, возвращает ли PromQL данные около `startsAt` и доступен ли `PROMETHEUS_URL` из сети enricher. Для событий Kubernetes проверьте ServiceAccount, ClusterRoleBinding и `ENRICH_K8S_CONTEXT`. У вымышленного пода из теста событий может не быть.

## Алерты приходят по одному <!-- redis -->

```bash
kubectl -n incidentgpt get service,endpoints incidentgpt-redis
kubectl -n incidentgpt logs deploy/incidentgpt-backend --tail=60
```

Проверьте `REDIS_ADDR` в обоих сервисах и адреса Redis. Сравните пространство имён и время поступления алертов. По умолчанию группа закрывается через 40 секунд после первого алерта. Если отпечаток повторяется, запись обновляется.

## Ошибка Telegram или модели <!-- worker -->

```bash
kubectl -n incidentgpt logs deploy/ai-worker --tail=60
kubectl -n incidentgpt logs deploy/incidentgpt-sanitizer --tail=60
```

Проверьте, может ли бот писать в выбранный канал. При ответе 401 от OpenRouter проверьте адрес провайдера и ключи Secret. Если sanitizer отклоняет запросы, сверьте общий ключ и время на всех трёх сервисах. Не отключайте режим fail-closed.

Если включён мониторинг компонентов, откройте `/operations`. При первом запуске управление моделью начинается с паузы. Во время паузы обработчик продолжает доставлять отдельные алерты.

## Разбор есть только в Telegram <!-- callback -->

```bash
kubectl -n incidentgpt get deploy ai-worker -o jsonpath='{.spec.template.spec.containers[0].env[?(@.name=="ANALYSIS_CALLBACK_URL")].value}'
```

В базовом режиме результат должен поступать на `/api/v1/incidents/by-group/analysis`. Проверьте путь `/api/v1/ingest` в `GROUP_BACKEND_URL` и `/incident-group` в `AI_WORKER_URL`. Для режима durable проверьте очередь заданий и служебные токены.

## В карточке нет логов <!-- logs -->

Сверьте `LOGS_STORE_URL` и `LOGS_STORE_INDEX` в обоих сервисах. Проверьте интервал поиска и [типы полей](logs.md) с пространством имён и именем пода.
