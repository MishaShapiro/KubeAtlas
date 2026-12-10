import type { TopicBody } from '../types'

const basics: TopicBody = {
  useCases: [
    'Понять, что сломалось, до того как об этом напишут пользователи.',
    'Найти причину медленного запроса в цепочке из десятка микросервисов.',
    'Договориться с бизнесом о надёжности: SLO вместо «чтобы всегда работало».',
  ],
  sections: [
    { id: 'pillars', title: 'Три столпа: метрики, логи, трейсы', blocks: [
      { type: 'compare', items: [
        { title: 'Метрики', subtitle: 'что происходит', points: ['Числа во времени: RPS, ошибки, latency, CPU', 'Дёшево хранить, удобно строить графики и алерты', 'Prometheus, VictoriaMetrics, Grafana'] },
        { title: 'Логи', subtitle: 'почему', points: ['События с подробностями: ошибка, stack trace, id запроса', 'Дорого хранить в объёме', 'Loki, ELK / OpenSearch, Fluent Bit, Vector'] },
        { title: 'Трейсы', subtitle: 'где именно', points: ['Путь одного запроса через все сервисы', 'Видно, какой вызов тормозит', 'OpenTelemetry, Jaeger, Tempo'] },
      ] },
      { type: 'p', text: '**Мониторинг** отвечает на заранее известные вопросы («жив ли сервис? сколько 5xx?»). **Observability** — свойство системы, позволяющее разобраться в **новой, непредвиденной** проблеме по её внешним сигналам. На практике: метрики говорят, что что-то не так, трейсы — где, логи — почему. Связывают их общим `trace_id`.' },
    ] },
    { id: 'what', title: 'Что мониторить', blocks: [
      { type: 'table', head: ['Подход', 'Для чего', 'Метрики'], rows: [
        ['**Golden signals** (Google SRE)', 'Любой сервис', 'Latency, Traffic, Errors, Saturation'],
        ['**RED**', 'Сервисы, обрабатывающие запросы', 'Rate, Errors, Duration'],
        ['**USE**', 'Ресурсы: CPU, диск, сеть', 'Utilization, Saturation, Errors'],
      ] },
      { type: 'list', items: [
        '**Infrastructure monitoring** — ноды, диски, сеть, Kubernetes (node-exporter, kube-state-metrics).',
        '**Application monitoring** — бизнес- и технические метрики приложения: RPS, ошибки, время ответа, длина очередей, число заказов.',
        '**White box** — смотрим изнутри (метрики и логи приложения). **Black box** — проверяем снаружи, как пользователь (blackbox exporter, синтетические проверки).',
      ] },
    ] },
    { id: 'pull-push', title: 'Pull vs push', blocks: [
      { type: 'compare', items: [
        { title: 'Pull (Prometheus)', points: ['Сервер сам опрашивает `/metrics` целей', 'Сразу видно, что цель недоступна (`up == 0`)', 'Нужен service discovery и сетевой доступ к целям'] },
        { title: 'Push (Graphite, OTLP, StatsD)', points: ['Приложение само отправляет данные', 'Удобно для короткоживущих задач и за NAT', 'Сложнее понять «цель молчит или умерла?»'] },
      ] },
    ] },
    { id: 'slo', title: 'Перцентили и SLI / SLO / SLA', blocks: [
      { type: 'p', text: 'Среднее время ответа обманывает: 99 быстрых запросов скрывают один очень медленный. Поэтому смотрят **перцентили**: p50 (медиана) — половина запросов быстрее этого значения; **p95/p99** — 95%/99% запросов быстрее; хвост p99 — это и есть «тормоза» для заметной части пользователей.' },
      { type: 'table', head: ['Термин', 'Что это', 'Пример'], rows: [
        ['**SLI**', 'Измеряемый показатель качества', 'Доля успешных запросов; доля запросов быстрее 300 мс'],
        ['**SLO**', 'Внутренняя цель по SLI', '99,9% успешных запросов за 30 дней'],
        ['**SLA**', 'Договор с клиентом и последствия нарушения', '99,5%, иначе компенсация'],
        ['**Error budget**', '100% − SLO: сколько ошибок «можно»', '0,1% ≈ 43 минуты недоступности в месяц'],
      ] },
      { type: 'callout', tone: 'tip', text: 'Error budget связывает разработку и эксплуатацию: бюджет есть — выкатываем фичи, бюджет кончился — занимаемся надёжностью. SLO всегда строже SLA, чтобы был запас.' },
    ] },
  ],
  commands: [{ title: 'PromQL на каждый день', commands: [
    { cmd: 'sum(rate(http_requests_total{job="api"}[5m]))', desc: 'RPS сервиса.' },
    { cmd: 'sum(rate(http_requests_total{job="api",code=~"5.."}[5m])) / sum(rate(http_requests_total{job="api"}[5m]))', desc: 'Доля ошибок 5xx.' },
    { cmd: 'histogram_quantile(0.99, sum by (le) (rate(http_request_duration_seconds_bucket{job="api"}[5m])))', desc: 'p99 времени ответа по гистограмме.' },
    { cmd: 'up == 0', desc: 'Цели, которые Prometheus не может опросить.' },
  ] }],
  pitfalls: [
    { title: 'Алерты на всё подряд', severity: 'warn', symptom: 'Десятки алертов в день, дежурный их не читает.', diagnose: ['# статистика срабатываний за месяц: сколько из них требовали действий?'], fix: 'Алертить на симптомы, видимые пользователю (ошибки, latency, SLO burn rate), а не на каждую причину (CPU 80%). Остальное — на дашборды.' },
  ],
  checklist: [
    'Что такое observability и чем она отличается от мониторинга?',
    'Что такое метрики, логи и трейсы? Зачем нужно всё три?',
    'Какие метрики нужно собирать? Что такое golden signals / RED / USE?',
    'Чем pull-модель отличается от push-модели?',
    'Чем black box мониторинг отличается от white box?',
    'Что такое медиана и перцентиль? Почему среднее время ответа — плохая метрика?',
    'Что такое SLI, SLO, SLA и error budget?',
  ],
  docs: [
    { title: 'Google SRE Book: Monitoring Distributed Systems', url: 'https://sre.google/sre-book/monitoring-distributed-systems/' },
    { title: 'Google SRE Book: Service Level Objectives', url: 'https://sre.google/sre-book/service-level-objectives/' },
  ],
  related: ['monitoring', 'logging', 'tracing', 'victoriametrics', 'incident-management'],
}

const victoriaMetrics: TopicBody = {
  useCases: [
    'Хранить метрики год и больше для capacity planning и отчётов.',
    'Один глобальный взгляд на метрики из нескольких кластеров и ЦОДов.',
    'Снизить потребление памяти и диска по сравнению с «голым» Prometheus.',
  ],
  sections: [
    { id: 'why', title: 'Зачем что-то кроме Prometheus', blocks: [
      { type: 'p', text: 'Prometheus — один процесс с локальным диском. Он отлично собирает метрики и считает алерты, но:' },
      { type: 'list', items: [
        'Не масштабируется горизонтально и не реплицирует данные — умер диск, пропала история.',
        'Долгое хранение на локальном диске дорого и неудобно; обычно retention 15–30 дней.',
        'Каждый кластер — свой Prometheus, общего вида нет.',
      ] },
      { type: 'p', text: 'Решение — **remote_write**: Prometheus (или агент) отправляет метрики в долговременное хранилище. Варианты: **VictoriaMetrics**, **Thanos**, **Grafana Mimir**, Cortex.' },
    ] },
    { id: 'vm', title: 'VictoriaMetrics', blocks: [
      { type: 'list', items: [
        '**Single-node** — один бинарник, совместим с Prometheus API и PromQL (расширение MetricsQL). Grafana подключается как к Prometheus.',
        '**Cluster**: `vminsert` (приём) → `vmstorage` (хранение, шардирование) ← `vmselect` (запросы). Компоненты масштабируются независимо.',
        '**vmagent** — лёгкий сборщик: скрейпит цели как Prometheus и шлёт через remote_write, буферизует на диске при недоступности хранилища.',
        '**vmalert** — вычисляет правила алертов и записи, отправляет в Alertmanager.',
        'Сильные стороны: экономия RAM и диска (хорошее сжатие), простая эксплуатация.',
      ] },
      { type: 'code', lang: 'yaml', title: 'prometheus.yml — отправка в VictoriaMetrics', code: `global:
  scrape_interval: 30s
  external_labels:
    cluster: prod-eu

remote_write:
  - url: http://vminsert.monitoring:8480/insert/0/prometheus/api/v1/write
    queue_config:
      max_samples_per_send: 10000`, explain: [
        { key: 'external_labels', text: 'Метка кластера добавляется ко всем рядам — в общем хранилище можно различить, откуда пришли данные.' },
        { key: '/insert/0/', text: 'В кластерной версии `0` — id тенанта (accountID). У single-node URL проще: `http://vm:8428/api/v1/write`.' },
        { key: 'queue_config', text: 'Пакетная отправка; при недоступности хранилища Prometheus держит очередь в WAL ограниченное время.' },
      ] },
    ] },
    { id: 'compare', title: 'Сравнение', blocks: [
      { type: 'table', head: ['', 'Prometheus', 'VictoriaMetrics', 'Thanos / Mimir'], rows: [
        ['Масштабирование', 'Вертикальное', 'Cluster-версия', 'Горизонтальное'],
        ['Долгое хранение', 'Локальный диск', 'Свой диск, эффективное сжатие', 'Объектное хранилище (S3)'],
        ['Сложность', 'Низкая', 'Низкая–средняя', 'Выше: много компонентов'],
        ['Язык запросов', 'PromQL', 'MetricsQL (⊃ PromQL)', 'PromQL'],
      ] },
    ] },
  ],
  commands: [{ title: 'Команды', commands: [
    { cmd: 'curl -s "http://vm:8428/api/v1/query?query=up" | jq ".data.result | length"', desc: 'Запрос через Prometheus-совместимый API.' },
    { cmd: 'curl -s http://vm:8428/api/v1/status/tsdb | jq ".data.seriesCountByMetricName[:5]"', desc: 'Метрики с наибольшим числом рядов — поиск кардинальности.' },
    { cmd: 'curl -s http://vmagent:8429/targets', desc: 'Статус целей vmagent.' },
  ] }],
  pitfalls: [
    { title: 'Взрыв кардинальности', severity: 'critical', symptom: 'Хранилище съедает память и диск, запросы тормозят.', diagnose: ['curl -s http://vm:8428/api/v1/status/tsdb | jq .data.seriesCountByLabelName'], fix: 'Не класть в метки неограниченные значения (user_id, URL с id, trace_id). Отбрасывать лишнее через `metric_relabel_configs`.' },
  ],
  checklist: [
    'Как работает Prometheus? Что такое pull-модель и exporters?',
    'Почему Prometheus не подходит для хранения метрик годами?',
    'Что такое remote_write?',
    'Что такое VictoriaMetrics и из каких компонентов состоит кластерная версия?',
    'Какие ещё варианты long-term storage для Prometheus вы знаете?',
    'Что такое кардинальность метрик и чем она опасна?',
  ],
  docs: [
    { title: 'VictoriaMetrics docs', url: 'https://docs.victoriametrics.com/' },
    { title: 'Prometheus: remote write', url: 'https://prometheus.io/docs/practices/remote_write/' },
  ],
  related: ['monitoring', 'observability-basics', 'incident-management'],
}

const tracing: TopicBody = {
  useCases: [
    'Запрос выполняется 3 секунды — какой из 12 сервисов виноват?',
    'Карта зависимостей сервисов строится автоматически по трейсам.',
    'Из лога ошибки по `trace_id` перейти ко всему пути запроса.',
  ],
  sections: [
    { id: 'concepts', title: 'Trace и span', blocks: [
      { type: 'list', items: [
        '**Trace** — весь путь одного запроса через систему. Идентифицируется `trace_id`.',
        '**Span** — одна операция внутри трейса: HTTP-вызов, запрос в БД. У span есть начало, длительность, атрибуты и родительский span.',
        '**Context propagation** — `trace_id` передаётся между сервисами в заголовке `traceparent` (стандарт W3C Trace Context). Без этого трейс рвётся на куски.',
        '**Sampling** — сохранять не каждый трейс: head-based (решение в начале, например 10%) или tail-based (в Collector: сохранить все медленные и с ошибками).',
      ] },
      { type: 'code', lang: 'text', title: 'Трейс в Jaeger', code: `GET /checkout                          ████████████████████████  1.84s  frontend
├─ POST /orders                          ██████████████████████  1.79s  orders
│  ├─ SELECT … FROM carts                 ██                     0.08s  postgres
│  ├─ GET /stock                          ███                    0.12s  inventory
│  └─ POST /payments                         ████████████████    1.52s  payments  ← здесь
│     └─ POST bank.example/api               ███████████████     1.49s  external
└─ PUBLISH order.created                                    █    0.01s  kafka` },
    ] },
    { id: 'otel', title: 'OpenTelemetry и Jaeger', blocks: [
      { type: 'p', text: '**OpenTelemetry (OTel)** — вендор-нейтральный стандарт и набор SDK для сбора трейсов, метрик и логов. Приложение инструментируется один раз (часто автоматически), а бэкенд можно поменять.' },
      { type: 'steps', items: [
        { title: 'SDK в приложении', text: 'Создаёт span-ы, пробрасывает контекст, отправляет данные по протоколу OTLP.' },
        { title: 'OTel Collector', text: 'Принимает, обогащает (метки Kubernetes), семплирует и отправляет данные в один или несколько бэкендов.' },
        { title: 'Бэкенд', text: '**Jaeger** (CNCF, свой UI), **Grafana Tempo** (дешёвое хранение в S3, просмотр в Grafana), Zipkin, SaaS.' },
      ] },
      { type: 'code', lang: 'yaml', title: 'Переменные окружения для автоинструментации', code: `env:
  - name: OTEL_SERVICE_NAME
    value: orders
  - name: OTEL_EXPORTER_OTLP_ENDPOINT
    value: http://otel-collector.observability:4317
  - name: OTEL_TRACES_SAMPLER
    value: parentbased_traceidratio
  - name: OTEL_TRACES_SAMPLER_ARG
    value: "0.1"`, explain: [
        { key: 'OTEL_SERVICE_NAME', text: 'Имя сервиса, под которым он виден в Jaeger.' },
        { key: '4317', text: 'Стандартный порт OTLP/gRPC (4318 — OTLP/HTTP).' },
        { key: 'parentbased_traceidratio', text: 'Если вызывающий сервис уже решил сохранять трейс — сохраняем; иначе берём 10% новых трейсов.' },
      ] },
      { type: 'callout', tone: 'info', text: '**Error tracking** (Sentry) — смежная система: собирает исключения приложения с контекстом и группирует их. Трейсинг отвечает «где медленно», error tracking — «какие ошибки и сколько пользователей задело».' },
    ] },
  ],
  commands: [{ title: 'Команды', commands: [
    { cmd: 'kubectl port-forward -n observability svc/jaeger-query 16686', desc: 'Открыть UI Jaeger на localhost:16686.' },
    { cmd: 'curl -H "traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01" http://api/orders', desc: 'Отправить запрос с заданным trace_id и найти его в Jaeger.' },
  ] }],
  pitfalls: [
    { title: 'Трейсы обрываются', severity: 'warn', symptom: 'В Jaeger вместо одного трейса — несколько несвязанных кусков.', diagnose: ['# проверить заголовок traceparent на входе каждого сервиса'], fix: 'Какой-то сервис или прокси не пробрасывает заголовки контекста. Инструментировать HTTP-клиент, настроить propagation в ingress/mesh.' },
  ],
  checklist: [
    'Что такое distributed tracing и когда он нужен?',
    'Что такое trace и span?',
    'Как trace_id передаётся между сервисами?',
    'Что такое OpenTelemetry? Чем он отличается от Jaeger?',
    'Зачем нужно семплирование трейсов?',
    'Чем трейсинг отличается от error tracking (Sentry)?',
  ],
  docs: [
    { title: 'OpenTelemetry docs', url: 'https://opentelemetry.io/docs/' },
    { title: 'Jaeger docs', url: 'https://www.jaegertracing.io/docs/' },
  ],
  related: ['observability-basics', 'logging', 'monitoring'],
}

const incidents: TopicBody = {
  useCases: [
    'Ночью упал сервис — кого разбудить, кто принимает решения, как сообщить пользователям.',
    'После инцидента — постмортем и задачи, чтобы он не повторился.',
    'Настроить Alertmanager так, чтобы алерты приходили нужной команде в нужный канал.',
  ],
  sections: [
    { id: 'alertmanager', title: 'Alertmanager', blocks: [
      { type: 'p', text: 'Prometheus/vmalert вычисляют правила и шлют сработавшие алерты в **Alertmanager**. Он отвечает за всё, что дальше:' },
      { type: 'list', items: [
        '**Grouping** — 50 упавших Pod одного сервиса = одно уведомление.',
        '**Routing** — по меткам (`team`, `severity`) выбрать получателя: Telegram, Slack, почта, PagerDuty.',
        '**Inhibition** — если лежит весь кластер, не слать алерты про каждый сервис в нём.',
        '**Silences** — временно заглушить алерт на время работ.',
      ] },
      { type: 'code', lang: 'yaml', title: 'alertmanager.yml', code: `route:
  receiver: default
  group_by: [alertname, namespace]
  group_wait: 30s
  repeat_interval: 4h
  routes:
    - matchers: [severity="critical"]
      receiver: oncall-phone
    - matchers: [team="payments"]
      receiver: payments-chat

inhibit_rules:
  - source_matchers: [alertname="ClusterDown"]
    target_matchers: [severity="warning"]
    equal: [cluster]

receivers:
  - name: default
    telegram_configs:
      - chat_id: -100123456
        bot_token_file: /etc/alertmanager/telegram-token
  - name: oncall-phone
    webhook_configs:
      - url: http://oncall-gateway/alert
  - name: payments-chat
    slack_configs:
      - channel: '#payments-alerts'
        api_url_file: /etc/alertmanager/slack-url`, explain: [
        { key: 'group_by', text: 'Алерты с одинаковыми значениями этих меток объединяются в одно уведомление.' },
        { key: 'group_wait', text: 'Подождать, пока соберётся группа, прежде чем отправить первое уведомление.' },
        { key: 'repeat_interval', text: 'Как часто напоминать о неразрешённом алерте.' },
        { key: 'severity="critical"', text: 'Критичное — дежурному на телефон; остальное — в чат.' },
        { key: 'inhibit_rules', text: 'При `ClusterDown` подавляются warning-алерты того же кластера.' },
        { key: 'bot_token_file', text: 'Секреты читаются из файлов (смонтированного Secret), а не лежат в конфиге.' },
      ] },
    ] },
    { id: 'process', title: 'Процесс инцидента', blocks: [
      { type: 'steps', items: [
        { title: 'Обнаружение', text: 'Алерт или жалоба пользователя. Дежурный подтверждает (acknowledge), что взял в работу.' },
        { title: 'Оценка и объявление', text: 'Определить severity (SEV1 — всё лежит, SEV3 — деградация части функций), завести канал инцидента.' },
        { title: 'Роли', text: '**Incident commander** координирует и принимает решения, ответственный за коммуникацию сообщает статус, инженеры чинят.' },
        { title: 'Смягчение (mitigation)', text: 'Сначала восстановить сервис: откат релиза, переключение трафика, масштабирование. Расследование — потом.' },
        { title: 'Постмортем', text: 'Хронология, причина, влияние, что помогло и что мешало, задачи с владельцами и сроками. **Blameless**: ищем слабые места системы и процессов, а не виноватого.' },
      ] },
      { type: 'list', items: [
        '**On-call** — график дежурств (ротация, primary/secondary, эскалация), компенсация, разумная нагрузка.',
        'Метрики процесса: **MTTD** (время обнаружения), **MTTR** (время восстановления), частота инцидентов.',
        'Каждый алерт должен иметь **runbook** — что проверить и что делать.',
        'Инструменты: Grafana OnCall / IRM, PagerDuty, Opsgenie, statuspage для пользователей.',
      ] },
    ] },
  ],
  commands: [{ title: 'amtool', commands: [
    { cmd: 'amtool alert query --alertmanager.url=http://alertmanager:9093', desc: 'Активные алерты.' },
    { cmd: 'amtool silence add alertname=NodeDown instance=node-3 --duration=2h --comment="плановые работы"', desc: 'Заглушить алерт на время работ.' },
    { cmd: 'amtool check-config alertmanager.yml', desc: 'Проверить конфиг перед применением.' },
    { cmd: 'amtool config routes test --config.file=alertmanager.yml severity=critical team=payments', desc: 'Куда уйдёт алерт с такими метками.' },
  ] }],
  pitfalls: [
    { title: 'Алерт без действия', severity: 'warn', symptom: 'Дежурного будят, но сделать ничего нельзя или не нужно.', diagnose: ['# для каждого алерта: был ли за месяц хоть один случай, когда он потребовал действий?'], fix: 'Каждый пейджинговый алерт должен быть срочным, видимым пользователю и требовать действия. Остальное — в чат или на дашборд. Добавить `runbook_url` в аннотации.' },
  ],
  checklist: [
    'Как работает Alertmanager? Что такое grouping, routing, inhibition, silence?',
    'Какой алерт можно назвать хорошим?',
    'Как организовать on-call процесс в команде?',
    'Что вы делаете первым делом при инциденте в production?',
    'Что такое постмортем и почему он должен быть blameless?',
    'Что такое MTTR и MTTD?',
  ],
  docs: [
    { title: 'Alertmanager', url: 'https://prometheus.io/docs/alerting/latest/alertmanager/' },
    { title: 'Google SRE Book: Managing Incidents', url: 'https://sre.google/sre-book/managing-incidents/' },
    { title: 'Google SRE Book: Postmortem Culture', url: 'https://sre.google/sre-book/postmortem-culture/' },
  ],
  related: ['monitoring', 'observability-basics', 'troubleshooting', 'victoriametrics'],
}

const bundle: Record<string, TopicBody> = {
  'observability-basics': basics,
  victoriametrics: victoriaMetrics,
  tracing,
  'incident-management': incidents,
}
export default bundle
