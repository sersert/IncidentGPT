# Установка с Helm

Разверните IncidentGPT в отдельном тестовом кластере. В примере релиз и пространство имён называются incidentgpt. Redis хранит данные на отдельном томе. Интерфейс доступен через локальный порт.

## Перед установкой <!-- prerequisites -->

Понадобятся Helm, kubectl, Docker Buildx, доступный из кластера реестр образов, Prometheus и StorageClass по умолчанию для тома Redis на 2 ГиБ. Проверьте, к какому кластеру подключён kubectl.

```bash
git clone https://github.com/sersert/IncidentGPT.git
cd IncidentGPT
kubectl config current-context
kubectl -n kube-system get service kube-dns
```

Подготовьте [тестовый канал Telegram](../../../docs/telegram-setup.ru.md) и ключ OpenRouter. При проверке бот отправит сообщения в этот канал, а провайдер может списать деньги за запрос к модели.

## Соберите образы <!-- images -->

Укажите свой реестр и архитектуру узлов. Соберите пять образов из одного коммита. В образах `0.2.0` из настроек чарта ещё нет входа через браузерную сессию.

```bash
export REGISTRY=registry.example.com/your-project
export TAG="$(git rev-parse --short=12 HEAD)"
for component in ai-worker enricher sanitizer backend ui; do
  docker buildx build --platform linux/amd64 \
    --tag "$REGISTRY/incidentgpt-$component:$TAG" \
    --push "./$component"
done
```

## Заполните настройки <!-- values -->

```bash
umask 077
cp docs/examples/values-preview.yaml values-local.yaml
```

В [копии примера](../../../docs/examples/values-preview.yaml) укажите пути и теги пяти собранных образов. В `prometheusUrl` запишите адрес Prometheus внутри кластера, в `dnsResolver` укажите ClusterIP сервиса `kube-dns`. Для закрытого реестра настройте доступ к образам через Secret.

Оставьте ingress выключенным. На стенде cookie передаётся по HTTP только для проверки через локальный порт. Перед открытием доступа извне верните `BROWSER_SESSION_SECURE: "true"` и настройте TLS.

## Создайте секреты <!-- secrets -->

В [руководстве по санитайзеру](sanitizer.md) описано, каким клиентам нужен общий ключ подписи и как проверить правила на тестовых данных.

Сохраните пример в `values-secret.yaml`. Дважды выполните `openssl rand -hex 32`. Подставьте первый ключ во все три поля `<shared-key>`, второй укажите в `hashKey`. Заполните токен бота, идентификаторы канала и группы, ключ провайдера.

```yaml
incidentgpt-enricher:
  secretValues:
    sanitizerAuthSharedSecret: "<shared-key>"
ai-worker:
  secretValues:
    sanitizerAuthSharedSecret: "<shared-key>"
    openrouterApiKey: "<provider-key>"
    telegramBotToken: "<test-bot-token>"
  env:
    TELEGRAM_CHANNEL_ID: "<channel-id>"
    TELEGRAM_THREAD_CHAT_ID: "<discussion-group-id>"
incidentgpt-sanitizer:
  secretValues:
    authSharedSecret: "<shared-key>"
    hashKey: "<separate-hash-key>"
```

Запишите логин и новый пароль в `.env.reader`. По ним backend проверяет вход в интерфейс. Храните локальные файлы и содержимое Secret вне Git.

```text
username=operator
password=<unique-preview-password>
```

```bash
chmod 600 .env.reader values-secret.yaml values-local.yaml
kubectl create namespace incidentgpt
kubectl -n incidentgpt create secret generic incidentgpt-preview-reader \
  --from-env-file=.env.reader
```

## Установите чарт <!-- helm -->

```bash
helm dependency build --skip-refresh deploy/incidentgpt
helm lint deploy/incidentgpt -f values-local.yaml -f values-secret.yaml
helm upgrade --install incidentgpt deploy/incidentgpt \
  -n incidentgpt -f values-local.yaml -f values-secret.yaml \
  --wait --timeout 5m
kubectl -n incidentgpt get pods,pvc,svc
```

У тома Redis должен быть статус `Bound`, у подов все контейнеры должны быть готовы. Если под не запускается, [посмотрите его события](troubleshooting.md).

## Откройте сводку <!-- verify -->

```bash
kubectl -n incidentgpt port-forward service/incidentgpt-ui 8088:80
```

Откройте [http://127.0.0.1:8088](http://127.0.0.1:8088) и введите данные из `.env.reader`. На вкладке «Сеть» в браузере проверьте, что `/api/v1/dashboard/stats` возвращает HTTP 200. Запрос к `/healthz` проверяет только nginx.

Оставьте терминал открытым. Во втором окне [отправьте тестовый алерт](examples.md), затем подключите Alertmanager.
