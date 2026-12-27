# Отправка тестового алерта

Используйте стенд с Helm и закрытый тестовый канал. Каждая проверка может отправить сообщения в Telegram и вызвать платный запрос к модели.

## Отправьте один запрос <!-- direct-enricher -->

После [установки с Helm](installation.md) откройте порт сервиса enricher и оставьте терминал открытым.

```bash
kubectl -n incidentgpt port-forward service/incidentgpt-enricher 9099:9099
```

В другом терминале отправьте алерт. Время начала подставляется автоматически, чтобы в выборку попали свежие метрики.

```bash
curl --fail-with-body -sS http://127.0.0.1:9099/alert \
  -H 'Content-Type: application/json' --data-binary @- <<JSON
{
  "receiver": "preview",
  "status": "firing",
  "alerts": [{
    "status": "firing",
    "labels": {
      "alertname": "IncidentGPTPreview",
      "namespace": "incidentgpt",
      "severity": "warning"
    },
    "annotations": {"summary": "Test webhook"},
    "startsAt": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
    "endsAt": "0001-01-01T00:00:00Z"
  }]
}
JSON
```

Дождитесь первого сообщения в Telegram и найдите `IncidentGPTPreview` в [интерфейсе](web-ui.md). По умолчанию чарт отводит 40 секунд на сбор группы. Ответ модели может занять больше времени. У тестового алерта нет реального пода, поэтому сведения о нём могут отсутствовать.

## Проверьте группировку <!-- cascade -->

Первый алерт запускает таймер. По умолчанию в Helm он срабатывает через 40 секунд. На схеме ещё два алерта приходят через 12 и 29 секунд. Таймер продолжает отсчёт от первого алерта.

![Через 40 секунд после первого алерта enricher отправляет все три алерта из пространства имён payments одной группой.](../../public/images/grouping.svg)

Цикл отправляет все три алерта для `payment-svc` подряд. Выдерживать интервалы со схемы не нужно.

```bash
for name in KubePodCrashLooping KubeDeploymentReplicasMismatch HTTP5xxRateHigh; do
  curl --fail-with-body -sS http://127.0.0.1:9099/alert \
    -H 'Content-Type: application/json' --data-binary @- <<JSON
{"status":"firing","alerts":[{
  "status":"firing","fingerprint":"preview-$name",
  "labels":{"namespace":"payments","service":"payment-svc",
            "alertname":"$name","severity":"warning"},
  "startsAt":"$(date -u +%Y-%m-%dT%H:%M:%SZ)"
}]}
JSON
done
```

Если все три алерта поступили за время `CORR_SETTLE`, в очереди появится один инцидент с тремя алертами. Если они попали в разные карточки, [проверьте Redis и время поступления](troubleshooting.md).

## Подключите Alertmanager <!-- alertmanager -->

В предыдущих проверках запросы шли прямо в enricher. Для проверки маршрута добавьте следующие записи в настройки kube-prometheus-stack. Сохраните корневой получатель и существующие маршруты. Helm заменяет списки целиком. Поместите тестовый маршрут до первого подходящего правила, которое останавливает обработку.

```yaml
alertmanager:
  config:
    route:
      routes:
        - receiver: incident-enricher
          matchers:
            - 'alertname="IncidentGPTPreview"'
          continue: true
    receivers:
      - name: incident-enricher
        webhook_configs:
          - url: http://incidentgpt-enricher.incidentgpt.svc:9099/alert
            send_resolved: true
```

Сетевая политика enricher разрешает входящие запросы от Alertmanager из `monitoring`. Если он установлен в другом пространстве имён, проверьте NetworkPolicy.

## Проверьте правило Prometheus <!-- prometheusrule -->

Если используете Prometheus Operator, проверьте пространство имён и метку `release` в селекторах. Сохраните временное правило в файл `preview-rule.yaml` в рабочем каталоге тестового стенда.

```yaml
apiVersion: monitoring.coreos.com/v1
kind: PrometheusRule
metadata:
  name: incidentgpt-preview
  namespace: monitoring
  labels:
    release: kps
spec:
  groups:
    - name: incidentgpt.preview
      rules:
        - alert: IncidentGPTPreview
          expr: vector(1)
          labels:
            severity: warning
            namespace: incidentgpt
```

```bash
kubectl apply -f preview-rule.yaml
```

Убедитесь, что в Prometheus правило перешло в состояние firing, а Alertmanager выбрал тестовый маршрут. Дождитесь алерта в IncidentGPT. В течение двух минут бот может пропускать повторы с тем же отпечатком. Завершив проверку, удалите тестовое правило.

```bash
kubectl delete -f preview-rule.yaml
```

## Проверьте результат <!-- telegram-mock -->

В первом сообщении видны имя и метки алерта. В сводке перечислены алерты, которые попали в одну группу. Когда модель ответит, обработчик опубликует разбор отдельно. Если разбора нет, [проверьте состояние обработчика и ответ провайдера](troubleshooting.md).
