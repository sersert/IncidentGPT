# Как добавить логи

Подключите существующий индекс OpenSearch или Elasticsearch. Сборщик логов устанавливается отдельно от чарта.

## Прочитайте выдержку <!-- why -->

```text
[ERROR ×156] catalogue-674f789b65: circuit breaker 'List' is open
[ERROR ×16]  catalogue-674f789b65: database connection error
[WARN ×3]    session-db-7979d74bb: Read-only file system
```

В примере 156 строк содержали одну и ту же ошибку. По счётчику видно, повторяется ли сбой. Счётчик показывает число записей в логе, по нему нельзя определить количество затронутых пользователей.

## Проверьте индекс <!-- requirements -->

Найдите документ из нужного пространства имён. Enricher ожидает в ответе на поисковый запрос следующие поля.

| Поле | Значение |
| --- | --- |
| `@timestamp` | Время записи |
| `log` или `message` | Текст сообщения |
| `kubernetes.namespace_name` | Пространство имён |
| `kubernetes.pod_name` | Имя пода |

Проверьте точный поиск по подполям `.keyword` для полей Kubernetes. При несовпадении типов запрос может вернуть пустую выборку без ошибки.

## Настройте оба сервиса <!-- wiring -->

```yaml
incidentgpt-enricher:
  env:
    logsStoreUrl: "http://opensearch.logging.svc:9200"
    logsStoreUser: ""
    logsStoreIndex: "logs-*"
    logsRangeBefore: "10m"
    logsRangeAfter: "2m"
    logsMaxLines: "40"
  logsStore:
    existingSecret: ""
    passwordKey: password

incidentgpt-backend:
  env:
    LOGS_STORE_URL: "http://opensearch.logging.svc:9200"
    LOGS_STORE_INDEX: "logs-*"
```

В `logsStoreUrl` укажите адрес API для enricher, в `LOGS_STORE_URL` адрес для карточки инцидента. Параметр `logsBaseUrl` задаёт ссылку на просмотр логов в браузере. Если нужен пароль, задайте `logsStore.existingSecret` для каждого клиента.

## Настройте Fluent Bit <!-- collector -->

В примере сборщик читает логи контейнеров из пространства имён `myapp` на каждом узле. Подключите каталог логов узла к сборщику. Укажите свой путь, адрес хранилища и префикс индекса.

```ini
[INPUT]
    Name tail
    Tag kube.myapp.*
    Path /var/log/containers/*_myapp_*.log
    multiline.parser docker, cri
    Mem_Buf_Limit 32MB
    Skip_Long_Lines On
    Inotify_Watcher Off

[FILTER]
    Name kubernetes
    Match kube.*
    Kube_Tag_Prefix kube.myapp.var.log.containers.
    Merge_Log On
    Keep_Log Off

[OUTPUT]
    Name opensearch
    Match kube.*
    Host opensearch.logging.svc
    Port 9200
    Logstash_Format On
    Logstash_Prefix logs-myapp
    Time_Key @timestamp
    Replace_Dots On
    Suppress_Type_Name On
```

Для Elasticsearch замените имя выходного модуля на `es`.

## Ограничьте объём логов <!-- prompt -->

В примере один под записал пять строк. Три раза база не ответила вовремя. В выдержке эти ошибки занимают одну строку со счётчиком `×3`. Предупреждение попадает в отдельную группу.

![Enricher пропускает строку INFO, объединяет три ошибки и оставляет предупреждение отдельно.](../../public/images/log-excerpt.svg)

Enricher ищет записи около `startsAt`, отдаёт приоритет поду из алерта, пропускает INFO и группирует повторяющиеся ошибки. По умолчанию интервал начинается за десять минут до алерта и заканчивается через две минуты после. Параметр `logsMaxLines` ограничивает число групп для разбора.

До передачи данных наружу проверьте [правила маскировки](../../../docs/security/data-sanitizer-ru.md) на тестовых логах.
