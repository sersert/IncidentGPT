# Рецепты Helm

Проверьте по одному изменению на тестовом релизе. Для каждого рецепта нужен небольшой файл настроек. Способ применения и отмены общий для всех примеров.

## Как применить рецепт <!-- apply -->

Сначала [установите тестовый релиз](installation.md). Сохраните исходные `values-local.yaml` и `values-secret.yaml`. Выберите **один** пример YAML ниже, запишите его в `recipe.yaml` и выполните подготовительные шаги. Команды запускайте из корня репозитория. До обновления проверьте контекст кластера.

```bash
kubectl config current-context
helm -n incidentgpt history incidentgpt
helm lint deploy/incidentgpt \
  -f values-local.yaml -f values-secret.yaml -f recipe.yaml
helm upgrade incidentgpt deploy/incidentgpt -n incidentgpt \
  -f values-local.yaml -f values-secret.yaml -f recipe.yaml \
  --wait --timeout 5m
```

Запишите номер текущей ревизии перед обновлением. Если `helm lint` нашёл ошибку, остановитесь и проверьте имена параметров. После обновления выполните проверку из рецепта. Перед следующим экспериментом верните исходные настройки.

## Ссылки на инструкции в алертах <!-- links -->

В примере указан адрес русских инструкций. Чтобы открывать английские, замените `/ru/` на `/en/`. Оставьте URL в кавычках.

```yaml
incidentgpt-enricher:
  env:
    runbookBaseUrl: "https://sersert.github.io/IncidentGPT/#/ru/runbooks"
```

Enricher дописывает к `RUNBOOK_BASE_URL` имя алерта в нижнем регистре. Если в правиле уже есть аннотация `runbook_url`, её значение сохранится. На странице [инструкций](runbooks.md) есть разделы для трёх алертов из [примера группировки](examples.md). Для остальных имён откроется список.

```bash
kubectl -n incidentgpt get deploy incidentgpt-enricher \
  -o jsonpath='{.spec.template.spec.containers[0].env[?(@.name=="RUNBOOK_BASE_URL")].value}{"\n"}'
```

**Проверка.** Допишите `/kubepodcrashlooping` к выведенному адресу и откройте его. Браузер должен перейти к проверке перезапусков. Для внутренней вики укажите её адрес и создайте страницы с такими же именами в нижнем регистре.

## Инструкции в карточке инцидента <!-- inline -->

Чтобы дежурный видел проверки прямо в IncidentGPT, подключите [пример ConfigMap](../../../docs/examples/runbooks.ru.yaml). В нём три коротких файла Markdown. Возьмите пароль оператора и общий ключ санитайзера из [тестовой установки](installation.md). Для `change-ingest-token` создайте отдельное значение командой `openssl rand -hex 32`. Заполните локальный файл `.env.runbooks` и ограничьте к нему доступ.

```text
timeline-read-password=<operator-password>
auth-shared-secret=<sanitizer-shared-key>
change-ingest-token=<new-random-token>
```

```bash
chmod 600 .env.runbooks
kubectl -n incidentgpt create secret generic incidentgpt-preview-knowledge \
  --from-env-file=.env.runbooks
kubectl -n incidentgpt create -f docs/examples/runbooks.ru.yaml
```

Чарт принимает только один источник учётных данных. В файле настроек очистите `readerAuth.existingSecret` и укажите в `TIMELINE_READ_USER` имя из `.env.reader`. Пароль и ключ санитайзера backend прочитает из нового Secret.

```yaml
incidentgpt-backend:
  readerAuth:
    existingSecret: ""
  changes:
    existingSecret: incidentgpt-preview-knowledge
  env:
    TIMELINE_READ_USER: operator
    RUNBOOK_DIRECTORY: /etc/incidentgpt/runbooks
  runbooks:
    existingConfigMap: incidentgpt-preview-runbooks
```

**Проверка.** Откройте тестовый инцидент с известным идентификатором кластера. На вкладке **Решения и runbooks** раскройте заголовок и сравните текст с ConfigMap. Если список пуст, проверьте идентификатор кластера и путь монтирования. При статусе `partial` или `unavailable` проверьте связь с санитайзером и [ограничения для файлов](../../../docs/roadmap/confirmed-memory.md).

## Группировка алертов с интервалом в минуту <!-- grouping -->

Если перезапуск и последующий рост 5xx попадают в разные инциденты, сравните пространства имён и время поступления алертов. Для одного пространства имён можно увеличить ожидание с 40 до 90 секунд. Карточка инцидента тоже появится позже.

```yaml
incidentgpt-enricher:
  env:
    corrSettle: "90s"
    corrWindow: "10m"
    rawDedupTtl: "2m"
```

В обычном режиме группировки отсчёт `corrSettle` начинается с первого алерта. `corrWindow` задаёт срок жизни группы в Redis. `rawDedupTtl` ограничивает повторы с одинаковым отпечатком в ленте одиночных уведомлений.

```bash
kubectl -n incidentgpt port-forward service/incidentgpt-enricher 9099:9099
```

**Проверка.** Во втором терминале запросите настройки запущенного сервиса. Убедитесь, что `redis.reachable` равно `true`, а `redis.settle` равно `1m30s`. Остановите проброс порта сочетанием Ctrl+C.

```bash
curl -fsS http://127.0.0.1:9099/status
```

## Доступ только для чтения <!-- viewer -->

В тестовом релизе должен быть включён вход через форму. Создайте локальный файл `.env.viewer` из двух строк, `username=observer` и `password=…`. Задайте новый пароль и имя, отличное от имени оператора. Ограничьте доступ к файлу.

```bash
chmod 600 .env.viewer
kubectl -n incidentgpt create secret generic incidentgpt-preview-viewer \
  --from-env-file=.env.viewer
```

```yaml
incidentgpt-backend:
  viewerAuth:
    existingSecret: incidentgpt-preview-viewer
```

**Проверка.** Войдите как `observer` в приватном окне. В шапке появится **Только просмотр**. Откройте очередь инцидентов. Наблюдателю доступны те же записи, что оператору, без права редактирования. Для Basic Auth нужна ещё и запись в файле паролей nginx.

## Сбор метрик через Prometheus <!-- metrics -->

Этот рецепт рассчитан на Prometheus Operator. Сверьте `release` с селектором ServiceMonitor и убедитесь, что Prometheus отслеживает пространство имён `incidentgpt`. Стандартная NetworkPolicy разрешает сбор метрик из `monitoring`.

```yaml
incidentgpt-enricher:
  serviceMonitor:
    enabled: true
    interval: 30s
    additionalLabels:
      release: kps
```

```bash
kubectl -n incidentgpt get servicemonitor incidentgpt-enricher
```

**Проверка.** В Prometheus откройте **Targets** и найдите enricher со статусом UP. Выполните запрос `incidentgpt_alerts_received_total`. До первого алерта счётчик может показывать ноль. Если цели нет в списке, проверьте селекторы. Если статус DOWN, проверьте порт 9099 и сетевую политику.

## Как отменить изменение <!-- rollback -->

Ещё раз проверьте историю. Если после вас релиз обновил другой оператор, сначала согласуйте с ним откат. Подставьте вместо `PREVIOUS_REVISION` номер ревизии, записанный перед тестом.

```bash
helm -n incidentgpt history incidentgpt
REVISION=PREVIOUS_REVISION
helm -n incidentgpt rollback incidentgpt "$REVISION" --wait --timeout 5m
helm -n incidentgpt status incidentgpt
```

Убедитесь, что релиз в состоянии `deployed`, и повторите проверку с исходными настройками. Созданные вручную Secret и ConfigMap останутся в кластере. Удаляйте только тестовые ресурсы, которыми никто больше не пользуется.
