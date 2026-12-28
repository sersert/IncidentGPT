# Установка с Helm

Разверните IncidentGPT в отдельном тестовом кластере. В примере релиз и пространство имён называются incidentgpt. Redis хранит данные на отдельном томе. Интерфейс доступен через локальный порт.

## Перед установкой <!-- prerequisites -->

Понадобятся Helm, kubectl 1.23+, OpenSSL, Prometheus и StorageClass по умолчанию для тома Redis на 2 ГиБ. Для сборки из исходников нужны Docker Buildx и доступный из кластера реестр. Проверьте, к какому кластеру подключён kubectl.

```bash
git clone https://github.com/sersert/IncidentGPT.git
cd IncidentGPT
kubectl config current-context
kubectl -n kube-system get service kube-dns
```

Подготовьте [тестовый канал Telegram](../../../docs/telegram-setup.ru.md) и ключ OpenRouter. При проверке бот отправит сообщения в этот канал, а провайдер может списать деньги за запрос к модели.

## Выберите образы <!-- images -->

**Готовый релиз.** [Генератор Helm](https://sersert.github.io/IncidentGPT/#/ru/configuration?s=generator) использует пять образов `ghcr.io/sersert/incidentgpt-*` с тегом `0.2.0` для Linux amd64. В этом релизе интерфейс использует Basic Auth и обращается к DNS по адресу `10.96.0.10`. Укажите домен, адрес Prometheus и ID чатов Telegram. Сохраните файл как `values-local.yaml`. Настройте TLS для ingress или отключите ingress для локальной проверки. Переходите к [созданию Secret](https://sersert.github.io/IncidentGPT/#/ru/installation?s=secrets), включая шаг с `htpasswd`.

**Сборка из исходников.** Выберите этот вариант, если в кластере другой адрес DNS или нужен вход через форму. Укажите свой реестр и архитектуру узлов. Соберите все пять образов из одного коммита.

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

Для сборки из исходников скопируйте [пример настроек](../../../docs/examples/values-preview.yaml) и узнайте адрес DNS в кластере.

```bash
cp docs/examples/values-preview.yaml values-local.yaml
kubectl -n kube-system get service kube-dns -o jsonpath='{.spec.clusterIP}{"\n"}'
```

Укажите пути и теги пяти образов. Скопируйте полученный ClusterIP в `incidentgpt-ui.dnsResolver`. Укажите адрес Prometheus в `incidentgpt-enricher.env.prometheusUrl`, а ID канала и группы в `ai-worker.env`. Для закрытого реестра настройте доступ к образам через Secret.

Для локальной проверки входа оставьте ingress выключенным. На стенде cookie передаётся по HTTP через локальный порт. Перед открытием доступа извне верните `BROWSER_SESSION_SECURE: "true"` и настройте TLS.

## Создайте Secret <!-- secrets -->

Чарт читает учётные данные через `existingSecret`. Создайте Secret в том же пространстве имён, что и релиз. Храните локальные файлы вне Git. Перед их созданием в новой тестовой копии репозитория выполните `umask 077`.

Запишите ключ тестового провайдера и токен бота в `.env.worker`.

```text
OPENROUTER_API_KEY=<provider-key>
TELEGRAM_BOT_TOKEN=<test-bot-token>
```

Запишите данные для входа в `.env.reader`.

```text
username=operator
password=<unique-preview-password>
```

Для нового стенда создайте два независимых ключа. Enricher, воркер и [санитайзер](sanitizer.md) используют один `auth-shared-secret`. Только санитайзер читает `hash-key` для псевдонимов ресурсов. При обновлении сохраните уже созданные ключи.

```bash
umask 077
chmod 600 .env.worker .env.reader
openssl rand -hex 32 | sed 's/^/auth-shared-secret=/' > .env.shared
openssl rand -hex 32 | sed 's/^/hash-key=/' > .env.hash
kubectl create namespace incidentgpt
kubectl -n incidentgpt create secret generic incidentgpt-sanitizer \
  --from-env-file=.env.shared --from-env-file=.env.hash
kubectl -n incidentgpt create secret generic incidentgpt-ai-worker \
  --from-env-file=.env.worker --from-env-file=.env.shared
kubectl -n incidentgpt create secret generic incidentgpt-reader \
  --from-env-file=.env.reader
```

**Только для Basic.** Для релиза `0.2.0` создайте ещё один Secret с помощью `htpasswd`. Когда утилита запросит пароль, введите пароль из `.env.reader`. Для входа через форму пропустите этот шаг.

```bash
htpasswd -cB .env.htpasswd operator
kubectl -n incidentgpt create secret generic incidentgpt-ui-auth \
  --from-file=htpasswd=.env.htpasswd
```

## Установите чарт <!-- helm -->

```bash
helm dependency build --skip-refresh deploy/incidentgpt
helm lint deploy/incidentgpt -f values-local.yaml
helm upgrade --install incidentgpt deploy/incidentgpt \
  -n incidentgpt -f values-local.yaml \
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
