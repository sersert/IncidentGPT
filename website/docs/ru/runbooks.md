# Инструкции по алертам

Возьмите метки и время начала алерта из карточки инцидента. В примерах Deployment и Service называются payment-svc, пространство имён — payments. Подставьте свои имена. Команды только читают данные кластера.

## KubePodCrashLooping
<!-- kubepodcrashlooping -->

**Найдите контейнер, который перезапускается.** Проверьте контекст кластера и сверьте имя пода с алертом. Если в поде несколько контейнеров, падать может и вспомогательный.

```bash
kubectl config current-context
kubectl -n payments get pods -o wide
```

Замените оба имени в командах ниже. Пока под ещё существует, посмотрите причину последнего завершения, число перезапусков и события. В логах могут быть конфиденциальные данные.

```bash
POD=payment-svc-79d6d94d6c-x2v7k
CONTAINER=api
kubectl -n payments describe pod "$POD"
kubectl -n payments logs "$POD" -c "$CONTAINER" --previous --tail=80
```

| Наблюдение | Что проверить |
| --- | --- |
| В `Last State` указано `OOMKilled` | Сравните расход памяти перед завершением с лимитом контейнера. Проверьте, хватало ли памяти на узле. |
| После `Liveness probe failed` идёт `Killing` | Сопоставьте время запуска с настройками пробы и предыдущей рабочей версией. |
| Процесс завершается с ошибкой приложения | Передайте владельцу сервиса первую ошибку, тег образа и время. Скройте учётные данные. |

**Восстановление.** Реплики снова в состоянии Ready, счётчики перезапусков не растут за всё окно проверки алерта. Если под уже удалён, поищите его имя в [архиве логов](logs.md).

## KubeDeploymentReplicasMismatch
<!-- kubedeploymentreplicasmismatch -->

**Уточните, на чём остановилось обновление.** Сравните `READY`, `UP-TO-DATE` и `AVAILABLE` с нужным числом реплик. В событиях Deployment найдите имя нового ReplicaSet.

```bash
kubectl -n payments get deployment payment-svc
kubectl -n payments describe deployment payment-svc
kubectl -n payments get rs,pods -o wide
kubectl -n payments rollout history deployment/payment-svc
```

- При `FailedCreate` проверьте события нового ReplicaSet. Передайте команде платформы точный текст ошибки квоты или запрета на создание подов.
- Для подов в `Pending` проверьте события планировщика и заявки на тома. Если под запущен, но не готов, проверьте readiness-пробу и доступность зависимостей.
- Если ошибка только в новой версии, передайте ответственному за релиз оба тега и время первого сбоя. До решения об откате проверьте [перезапуски контейнеров](runbooks.md#kubepodcrashlooping).

```bash
kubectl -n payments rollout status deployment/payment-svc --timeout=60s
kubectl -n payments get deployment payment-svc
```

**Восстановление.** Обновление завершилось, число доступных реплик совпадает с заданным. По тайм-ауту `kubectl` перестаёт ждать. Проверьте события ещё раз.

## HTTP5xxRateHigh
<!-- http5xxratehigh -->

**Сравните долю ошибок с объёмом трафика.** Выполните запрос в Prometheus нужного кластера. Он покажет процент ответов 5xx за пять минут. Сверьте имя метрики и метки с правилом алерта.

```promql
100 *
  sum(rate(http_requests_total{namespace="payments",service="payment-svc",code=~"5.."}[5m]))
/
  sum(rate(http_requests_total{namespace="payments",service="payment-svc"}[5m]))
```

Отдельно выполните запрос из знаменателя. Если он равен нулю или ряд отсутствует, проверьте сбор метрик и число запросов на ingress. По пустому графику нельзя подтвердить восстановление.

```bash
kubectl -n payments get service payment-svc
kubectl -n payments get endpointslices \
  -l kubernetes.io/service-name=payment-svc -o yaml
```

Если готовых адресов нет, сопоставьте селектор Service с метками подов и проверьте [готовность реплик](runbooks.md#kubedeploymentreplicasmismatch). Если адреса готовы, сравните число ответов 5xx на ingress и в приложении за одну минуту. Передайте владельцу проблемного компонента маршрут и идентификатор запроса.

**Восстановление.** Убедитесь, что трафик вернулся, а доля ошибок ниже порога правила за всё окно наблюдения. Запишите время в [карточке инцидента](web-ui.md). Чтобы открывать инструкции из алертов, [настройте ссылки](cookbook.md).
