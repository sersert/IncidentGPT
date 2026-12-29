import type { Translation } from "./types";

export const ru = {
  meta: {
    title: "Документация IncidentGPT",
    description:
      "Установка IncidentGPT, проверка алертов из Alertmanager и разбор инцидентов Kubernetes.",
  },
  navigation: {
    overview: "Документация",
    quickstart: "Локальный запуск",
    installation: "Установка с Helm",
    examples: "Тестовый алерт",
    cookbook: "Рецепты Helm",
    webUi: "Разбор инцидента",
    runbooks: "Инструкции по алертам",
    logs: "Подключение логов",
    troubleshooting: "Диагностика",
    architecture: "Архитектура",
    configuration: "Конфигурация",
    sanitizer: "Санитайзер данных",
    limitations: "Ограничения",
  },
  common: {
    tableOfContents: "На этой странице",
    mobileNavigation: "Навигация",
    signIn: "Войти",
    navigation: "Навигация",
    openMenu: "Открыть меню",
    closeMenu: "Закрыть меню",
    skip: "Перейти к содержимому",

    copy: "Копировать",
    copied: "Скопировано",
    download: "Скачать",
    reset: "Сбросить",
    top: "Наверх",
    github: "GitHub",
    search: "Поиск по документации",
    noResults: "Ничего не найдено",
    breadcrumbsHome: "Документация",
    language: "Язык",
    theme: "Тема",
    dark: "Тёмная",
    light: "Светлая",
    system: "Системная",
    source: "Исходный текст",
    next: "Далее",
  },
  playground: {
    intro: "Измените пример или вставьте свой JSON до 64 КиБ. Санитайзер сразу применит стандартные правила. Используйте вымышленные данные.",
    input: "Входной JSON",
    sample: "Пример",
    clear: "Очистить",
    privacy: "Всё работает в этой вкладке. Сайт не отправляет и не сохраняет ваш JSON.",
    loading: "Загружаем санитайзер для браузера…",
    unavailable: "Не удалось загрузить санитайзер. Проверьте, включён ли WebAssembly, и обновите страницу.",
    checking: "Проверяем JSON…",
    empty: "Вставьте JSON или откройте пример.",
    invalid: "Проверьте синтаксис JSON.",
    line: "Строка",
    size: "Для примера нужен JSON размером до 64 КиБ. Сократите данные.",
    depth: "Глубина JSON превышает стандартный предел в 20 уровней.",
    alert: "Из одного алерта воркер собирает промпт и первое уведомление в Telegram. Логи попадают только в промпт. Текст уведомления показан до экранирования Markdown.",
    json: "Для произвольного JSON показаны результаты двух политик. По умолчанию они совпадают. Чтобы увидеть тексты сообщений, откройте пример и измените labels или annotations.",
  },
  sanitizerExample: {
    destination: "Получатель",
    input: "На входе",
    output: "Результат",
    count: "Замен",
    defaults: "Сравнить всех получателей при настройках по умолчанию",
    note: "Только политика ai-worker допускает открытые IP-адреса. Для выбранного получателя адрес скрыт частично даже в режиме none.",
  },
  motion: {
    grouping: "Три алерта за 40 секунд",
    groupingAlt:
      "Первый алерт запускает таймер. Ещё два приходят через 12 и 29 секунд. Через 40 секунд enricher отправляет группу в backend.",
    logs: "Пять строк лога, две группы",
    sanitizer: "Аннотации алерта в запросе к модели и сообщении Telegram",
    pause: "Приостановить анимацию",
    play: "Продолжить анимацию",
    replay: "Показать сначала",
  },
  hero: {
    description:
      "IncidentGPT объединяет алерты из Alertmanager в инциденты. В карточке можно сверить гипотезу модели с метриками Prometheus и событиями Kubernetes.",
    local: "Запустить локально",
    helm: "Установить с Helm",
    demoNote:
      "Пример с тестовыми данными. Диагностику и отчёты включают отдельно.",
  },
  demo: {
    label: "Интерактивный пример",
    queue: "Очередь инцидентов",
    severity: "Критический",
    status: "В работе",
    title: "KubePodCrashLooping",
    summary: "3 связанных алерта · payments",
    tabsLabel: "Пример вкладок инцидента",
    tabs: ["Обзор", "Расследование", "Инструкции", "Передача"],
    evidence: "Пример данных",
    footer: "В карточке доступны время событий и сведения о поде.",
    panels: [
      {
        title: "Рабочая гипотеза",
        body: "Контейнер достиг лимита памяти. Проверьте, хватало ли оставшихся реплик для обработки запросов.",
        items: [
          "KubePodCrashLooping · активен",
          "KubeDeploymentReplicasMismatch · готова 1 из 3",
          "HTTP5xxRateHigh · выше 5%",
        ],
      },
      {
        title: "Восстановите ход событий",
        body: "Перезапуск произошёл через пять минут после обновления. Сравните расход памяти до и после смены версии.",
        items: [
          "14:10 · установлен payment-svc v2.4.0",
          "14:15 · контейнер завершился с OOMKilled",
          "14:22 · доля ошибок превысила 5%",
        ],
      },
      {
        title: "Сверьтесь с инструкцией",
        body: "При прошлом сбое лимит памяти был ниже. Прежде чем повторять прежнее решение, сравните нагрузку и лимиты.",
        items: [
          "Лимит памяти · 512 МиБ",
          "Причина завершения · OOMKilled",
          "Осталось проверить нагрузку во время сбоя",
        ],
      },
      {
        title: "Подготовьте передачу смены",
        body: "Запишите последствия сбоя и оставшиеся вопросы. Сохраните черновик перед выходом из карточки.",
        items: [
          "Влияние · выросла доля HTTP 5xx",
          "Наблюдение · две реплики недоступны",
          "Дальше · сравнить расход памяти с нагрузкой",
        ],
      },
    ],
  },
  home: {
    start: "Первые шаги",
    operate: "На дежурстве",
    reference: "Справочник",
    example: "Почему выросло число ошибок?",
    exampleBody:
      "После обновления платёжного сервиса две реплики стали недоступны. Переключайте вкладки, чтобы сопоставить время событий и понять, что передать следующей смене.",
    walkthrough: "Разбор примера в интерфейсе",
  },
  pages: {
    architecture: {
      title: "Как обрабатывается алерт",
      description:
        "Проследите путь одного алерта от вебхука Alertmanager до уведомления в Telegram и карточки инцидента.",
    },
    configuration: {
      title: "Конфигурация",
      description:
        "Подготовьте файл значений Helm или найдите переменную нужного сервиса. В таблицах указаны значения по умолчанию для общего чарта.",
    },
  },
  architecture: {
    headings: {
      systemMap: "Карта системы",
      alertFlow: "Путь алерта",
      sequence: "Последовательность запросов",
      correlation: "Корреляция",
      sanitization: "Граница маскирования",
      failures: "Сценарии отказов",
    },
    diagramTitles: {
      system: "Схема архитектуры",
      sequence: "Диаграмма последовательности",
    },
    alertFlowSteps: [
      "Alertmanager отправляет запрос на /alert. Enricher запрашивает метрики Prometheus и события Kubernetes за период около начала алерта.",
      "Обработчик отправляет отдельное уведомление в Telegram, пока enricher собирает группу в Redis.",
      "Backend сохраняет группу и запрашивает разбор. Обработчик публикует ответ в Telegram и возвращает его в карточку инцидента.",
    ],
    flowLabels: {
      input: "Вход",
      action: "Действие",
      output: "Результат",
      dependency: "Зависимость",
      error: "Что может пойти не так",
    },
    flowSteps: [
      {
        title: "Алерт",
        input: "Запрос от Alertmanager",
        action: "Проверка и нормализация алертов",
        output: "Структура EnrichedAlert",
        dependency: "Маршрут Alertmanager и DNS сервиса",
        error: "Некорректный JSON или пустой список алертов",
      },
      {
        title: "Обогащение",
        input: "Метки, аннотации, startsAt, generatorURL",
        action:
          "Запросы в Prometheus, чтение Kubernetes API и поиск по хранилищу логов",
        output: "PromSample, K8sContext, выжимка логов, заметки и подсказки",
        dependency:
          "Prometheus API, RBAC сервис-аккаунта, опционально хранилище логов",
        error: "Частичный контекст и предупреждения в логах enricher",
      },
      {
        title: "Корреляция",
        input: "Обогащённый алерт с namespace и fingerprint",
        action: "HSet в grp:{namespace}, ожидание CORR_SETTLE",
        output:
          "Одна группа для backend, а при выключенном backend – для ai-worker",
        dependency: "Redis",
        error: "Откат на отправку алерта поодиночке",
      },
      {
        title: "Уведомление",
        input: "Обогащённый алерт",
        action: "POST /incident-raw и sendMessage в Telegram",
        output: "Алерт виден в канале",
        dependency: "Права бота в канале",
        error: "Ответ telegram_error и запись в логах ai-worker",
      },
      {
        title: "Разбор моделью",
        input: "Контекст Prometheus, Kubernetes и логов",
        action: "Воркер собирает запрос к модели из обработанных данных.",
        output: "Вероятная первопричина, шаги исправления и уверенность",
        dependency: "OpenRouter или другой OpenAI-совместимый API",
        error: "Алерт остаётся в канале без разбора",
      },
      {
        title: "Итоговое сообщение",
        input: "Ответ модели",
        action:
          "Комментарий или отдельное сообщение в Telegram плюс обратный вызов в backend",
        output: "Черновик разбора в Telegram и в карточке",
        dependency: "Telegram API, ANALYSIS_CALLBACK_URL для веба",
        error: "Ошибка доставки в логах обработчика",
      },
    ],
    correlationFacts: [
      { term: "Ключ Redis", value: "grp:{namespace}" },
      { term: "Поле", value: "Отпечаток алерта" },
      { term: "CORR_SETTLE", value: "40 секунд до отправки группы" },
      { term: "CORR_WINDOW", value: "10 минут до удаления ключа" },
    ],
    correlationCallout: {
      title: "Проверьте состав группы",
      body: "Два независимых сбоя в одном пространстве имён могут попасть в общую карточку. Очередь с повторами, зависимости и ручное разделение групп включаются отдельно.",
    },
    sanitizationParagraphs: [
      "Enricher проверяет алерты и группы перед отправкой. Воркер отдельно проверяет входные данные модели и текст для Telegram. От получателя зависит, какая часть адреса останется видна.",
      "При стандартной группировке алерты попадают в Redis до проверки группы. Ограничьте доступ к этому хранилищу отдельно.",
    ],
    failureHeaders: {
      component: "Что недоступно",
      behavior: "Как ведёт себя система",
    },
    failures: [
      {
        component: "OpenRouter или LLM",
        behavior:
          "Обработчик записывает ошибку в лог. Отдельный алерт по-прежнему может прийти в Telegram.",
      },
      {
        component: "Redis",
        behavior:
          "В базовом режиме алерты могут приходить по одному. Для продолжения работы очереди нужен Redis.",
      },
      {
        component: "Prometheus API",
        behavior:
          "Предупреждения по запросам метрик пишутся в лог, обогащение продолжается на остальном контексте.",
      },
      {
        component: "Kubernetes API",
        behavior: "Enricher продолжает обработку без сведений из Kubernetes.",
      },
      {
        component: "Хранилище логов",
        behavior: "В алерте не будет выдержки из логов.",
      },
      {
        component: "Sanitizer",
        behavior:
          "При ошибке проверки воркер пропускает соответствующий вызов модели или отправку сообщения в Telegram.",
      },
      {
        component: "Telegram",
        behavior:
          "ai-worker возвращает telegram_error на синхронных отправках и пишет ошибки асинхронных.",
      },
      {
        component: "Enricher",
        behavior: "Alertmanager не может доставить алерт в IncidentGPT.",
      },
      {
        component: "Backend",
        behavior:
          "В интерфейсе нет нового инцидента. Обработчик не получит группу.",
      },
      {
        component: "AI Worker",
        behavior:
          "Enricher или backend не может отправить подготовленный инцидент; ошибка пишется в лог.",
      },
      {
        component: "Веб-интерфейс",
        behavior: "Алерты и разбор по-прежнему приходят в Telegram.",
      },
    ],
  },
  configuration: {
    headings: {
      upgrade: "Обновление с 0.1.0",
      enricherEnv: "Переменные enricher",
      aiWorkerEnv: "Переменные AI Worker",
      backendEnv: "Переменные backend",
      promql: "Настройка метрик Prometheus",
      runbooks: "Ссылки на инструкции",
      generator: "Генератор Helm values",
    },
    tableHeaders: {
      variable: "Переменная",
      default: "По умолчанию в Helm-чарте",
      example: "Пример",
      purpose: "Смысл",
    },
    upgradeCallout: {
      title: "Параметры хранилища логов",
      body: "Замените ELASTICSEARCH_* на LOGS_STORE_*. В файле values переименуйте elasticsearchUrl в logsStoreUrl и блок elasticsearch в logsStore. Старые имена больше не читаются.",
    },
    backendIntro:
      "Если отключили backend и интерфейс, укажите адрес /incident-group сервиса ai-worker в groupBackendUrl.",
    promqlIntro:
      "Подставьте {{ .Namespace }} или {{ .Pod }} в шаблон запроса, чтобы ограничить выборку нужным пространством имён или подом.",
    runbooksIntro:
      "Enricher дописывает к RUNBOOK_BASE_URL имя алерта в нижнем регистре. Если правило уже задаёт runbook_url, ссылка из правила сохраняется.",
    metricLabels: {
      unit: "Единица",
      trend: "Тренд",
      series: "Серии",
      cardinality: "Кардинальность",
    },
    env: {
      enricher: {
        PROMETHEUS_URL: {
          description:
            "Базовый URL HTTP API Prometheus. Enricher ходит в /api/v1/query_range.",
        },
        PYTHON_BACKEND_URL: {
          description:
            "Фолбэк для одиночного алерта, когда корреляция через Redis выключена или недоступна.",
          note: "Имя в коде осталось от прошлой версии; Helm направляет переменную на ai-worker.",
        },
        GROUP_BACKEND_URL: {
          description: "Куда уходит собранная группа из Redis.",
          note: "С 0.2.0 зонтичный чарт направляет её в backend: тот сохраняет инцидент и передаёт тело в ai-worker. Если backend выключен, верните сюда /incident-group.",
        },
        RAW_BACKEND_URL: {
          description:
            "Куда сразу уходит сырой алерт, пока окно группы ещё открыто.",
        },
        CLUSTER_NAME: {
          description:
            "Метка кластера в обогащённом payload и шаблонах метрик.",
        },
        ENVIRONMENT: {
          description: "Метка окружения, добавляемая в контекст инцидента.",
        },
        REDIS_ADDR: {
          description: "Адрес Redis для корреляции по namespace и окну.",
          note: "При подключении внешнего Redis смените адрес и в настройках backend.",
        },
        REDIS_PASSWORD: {
          description:
            "Пароль Redis. Чарт рендерит его обычным значением переменной.",
          note: "Не сохраняйте пароль в Git.",
        },
        CORR_WINDOW: { description: "TTL ключа grp:{namespace} в Redis." },
        CORR_SETTLE: {
          description: "Интервал между первым алертом и отправкой группы.",
          note: "После этого интервала начинается новая группа.",
        },
        RAW_DEDUP_TTL: {
          description:
            "TTL дедупликации сырых алертов по fingerprint через SetNX. 0s отключает ключ дедупликации.",
        },
        PROM_RANGE_BEFORE: { description: "Окно метрик до startsAt алерта." },
        PROM_RANGE_AFTER: { description: "Окно метрик после startsAt алерта." },
        LOGS_STORE_URL: {
          description:
            "Поисковый API хранилища логов. Пусто – шаг обогащения логами молча пропускается.",
          note: "Переименована из ELASTICSEARCH_URL в 0.2.0. Старые имена не читаются, алиасов нет.",
        },
        LOGS_STORE_USER: {
          description:
            "Пользователь хранилища логов. Пароль приходит через LOGS_STORE_PASSWORD из logsStore.existingSecret.",
        },
        LOGS_STORE_INDEX: {
          description:
            "Шаблон индекса, в котором ищутся строки логов по алерту.",
        },
        LOGS_RANGE_BEFORE: { description: "Сколько логов смотреть до алерта." },
        LOGS_RANGE_AFTER: {
          description: "Сколько логов смотреть после алерта.",
        },
        LOGS_MAX_LINES: {
          description: "Сколько схлопнутых групп ошибок класть в промпт.",
        },
        LOGS_BASE_URL: {
          description:
            "База для ссылки на веб-интерфейс логов, которую добавляют в алерт.",
          note: "Не путать с LOGS_STORE_URL: здесь ссылка для инженера, а не адрес API, куда ходит enricher.",
        },
        SANITIZER_URL: {
          description:
            "Сервис Sanitizer, маскирующий секреты и персональные данные до выхода payload из кластера.",
        },
        SANITIZER_AUTH_SHARED_SECRET: {
          description:
            "HMAC-ключ для запросов к Sanitizer. Должен совпадать с ключом в sanitizer и ai-worker.",
        },
        RUNBOOK_BASE_URL: {
          description:
            "База для runbook_url вида base/alertname-в-нижнем-регистре.",
        },
        ENRICH_CLUSTER_CONTEXT: {
          description: "Включает PromQL-шаблоны уровня кластера.",
        },
        ENRICH_NODE_CONTEXT: {
          description: "Включает PromQL-шаблоны уровня ноды.",
        },
        ENRICH_WORKLOAD_CONTEXT: {
          description: "Включает PromQL-шаблоны уровня workload.",
        },
        ENRICH_EXTERNAL_CONTEXT: {
          description: "Включает PromQL-шаблоны внешних зависимостей.",
        },
        ENRICH_K8S_CONTEXT: {
          description:
            "Включает обогащение через Kubernetes API внутри кластера.",
        },
      },
      aiWorker: {
        LISTEN_ADDR: {
          description:
            "Адрес прослушивания для /healthz, /incident, /incident-raw и /incident-group.",
        },
        OPENROUTER_API_KEY: {
          description:
            "Обязательна. Ключ OpenRouter или другого OpenAI-совместимого эндпоинта chat completions.",
        },
        OPENROUTER_BASE_URL: { description: "Эндпоинт chat completions." },
        OPENROUTER_MODEL: {
          description: "Модель, которая уходит в payload запроса.",
        },
        OPENROUTER_TIMEOUT_SECONDS: {
          description: "HTTP-таймаут запроса к модели.",
          note: "Старый ключ REQUEST_TIMEOUT_SECONDS кодом не читается.",
        },
        OPENROUTER_MAX_TOKENS: {
          description: "Максимум токенов в ответе модели.",
          note: "В Helm values стоит 2000.",
        },
        TELEGRAM_BOT_TOKEN: {
          description: "Обязательна. Токен бота от @BotFather.",
        },
        TELEGRAM_CHANNEL_ID: {
          description:
            "Обязательна. Канал, куда идут сырые алерты, сводки и разбор.",
        },
        TELEGRAM_THREAD_CHAT_ID: {
          description:
            "В чарте поле пустое. Тогда воркер использует TELEGRAM_CHANNEL_ID. Ответы к посту канала появляются в связанной группе обсуждения.",
        },
        TELEGRAM_PARSE_MODE: { description: "Режим разметки для sendMessage." },
        ANALYSIS_CALLBACK_URL: {
          description:
            "Куда вернуть готовый разбор, чтобы его показал веб-интерфейс.",
          note: "Появилась в 0.2.0. Без неё разбор уходит только в Telegram, а в вебе инцидент остаётся в состоянии ожидания.",
        },
        SANITIZER_URL: {
          description:
            "Воркер проверяет данные до сборки промпта и текст каждого сообщения перед отправкой в Telegram.",
        },
        SANITIZER_AUTH_SHARED_SECRET: {
          description:
            "HMAC-ключ, общий с sanitizer и enricher. Значение должно совпадать у всех трёх компонентов.",
          note: "Все клиенты сервиса используют один ключ подписи. Для псевдонимов ресурсов нужен отдельный ключ.",
        },
      },
      backend: {
        LISTEN_ADDR: {
          description:
            "Адрес прослушивания API инцидентов, которым пользуется интерфейс.",
        },
        AI_WORKER_URL: {
          description:
            "Куда передаётся тело группы после сохранения инцидента.",
          note: "Без пути /incident-group сервер вернёт HTTP 404.",
        },
        FORWARD_TO_AI_WORKER: {
          description:
            "Сохраняет прежний путь в Telegram: backend передаёт тело группы дальше как есть.",
        },
        REDIS_ADDR: {
          description:
            "Хранилище инцидентов. Без Redis сервис держит состояние в памяти, и любой рестарт пода стирает историю.",
          note: "В Helm values стоит incidentgpt-redis:6379.",
        },
        PROMETHEUS_URL: {
          description: "Источник метрик для дашборда и прогнозов по нодам. Если адрес не задан, backend использует http://kps-kube-prometheus-stack-prometheus.monitoring:9090.",
        },
        LOGS_STORE_URL: {
          description:
            "Хранилище логов для вкладки «Логи» в инциденте. Пусто – вкладка не заполняется.",
        },
        LOGS_STORE_INDEX: { description: "Шаблон индекса для вкладки «Логи»." },
      },
    },
    metrics: {
      workload_cpu_usage: {
        description: "Потребление CPU вокруг момента срабатывания алерта.",
        unit: "ядра CPU",
        series: "Одна или несколько серий на namespace/под после агрегации.",
        trend: "rising – вторая половина окна выше первой минимум на 15%.",
        risk: "Высокая кардинальность, если лейблы пода и контейнера не свернуть до попадания в контекст алерта.",
      },
      workload_memory_working_set: {
        description: "Working set памяти подов в namespace алерта.",
        unit: "байты",
        series: "Обычно одна серия на под после sum by pod.",
        trend: "falling – поздние точки ниже ранних минимум на 15%.",
        risk: "Память шумит при перезапусках подов; держите запрос в пределах namespace.",
      },
      workload_pod_restarts: {
        description: "Недавние перезапуски контейнеров в namespace.",
        unit: "число перезапусков",
        series: "Одна серия на под или контейнер, если не агрегировать.",
        trend: "spike – последняя точка больше среднего более чем вдвое.",
        risk: "В нагруженных namespace вывод по контейнерам разрастается; агрегируйте, где возможно.",
      },
    },
  },
  generator: {
    title: "Генератор Helm values",
    description:
      "В релизе 0.2.0 интерфейс использует Basic и обращается к DNS по адресу 10.96.0.10. Для другого адреса DNS или входа через форму соберите образы из исходников. Укажите свои адреса интерфейса и Prometheus, а также ID чатов Telegram.",
    secretKeys: "Какие ключи нужны в Secret",
    createSecrets: "Создать Secret",
    authMode: "Вход в интерфейс",
    routing:
      "Добавьте тестовый маршрут в действующие списки. Сохраните корневой получатель и остальные маршруты.",
    umbrella: "values-incidentgpt.yaml",
    alertmanager: "Маршрут Alertmanager",
    fields: {
      clusterName: "Имя кластера",
      prometheusUrl: "Prometheus URL",
      redisAddress: "Адрес Redis",
      corrWindow: "Срок хранения группы в Redis",
      corrSettle: "Ожидание перед отправкой",
      openRouterModel: "Модель OpenRouter",
      telegramChannelId: "ID канала Telegram",
      telegramThreadChatId: "ID группы обсуждения",
      logsStoreUrl: "Адрес хранилища логов",
      uiHost: "Хост веб-интерфейса",
      registry: "Реестр образов",
      imageVersion: "Версия образов",
    },
  },
} as const satisfies Translation;
