import type { TopicBody } from '../../types'

const scheduling: TopicBody = {
  useCases: ['Выделенные ноды: GPU, high-memory, ноды для системных компонентов.', 'Разнесение реплик по зонам и нодам для отказоустойчивости.', 'Размещение кэша рядом с приложением (pod affinity) или подальше от «шумных соседей».'],
  sections: [
    { id: 'tools', title: 'Инструменты размещения', blocks: [
      { type: 'table', head: ['Механизм', 'Где задаётся', 'Смысл'], rows: [
        ['`nodeSelector`', 'Pod', 'Простое совпадение лейблов ноды'],
        ['`nodeAffinity`', 'Pod', 'Выражения In/NotIn/Exists; required или preferred'],
        ['`podAffinity` / `podAntiAffinity`', 'Pod', 'Рядом с / подальше от других Pod в топологии'],
        ['taints + tolerations', 'Нода + Pod', 'Нода отталкивает всех, кроме терпящих'],
        ['`topologySpreadConstraints`', 'Pod', 'Равномерное распределение с maxSkew'],
      ] },
      { type: 'callout', tone: 'info', text: 'Taint **не притягивает** Pod к ноде, а toleration лишь **разрешает** туда попасть. Чтобы GPU-Pod шли только на GPU-ноды, нужны и taint (не пускать чужих), и nodeAffinity (идти именно туда).' },
    ] },
    { id: 'yaml', title: 'Пример: HA-размещение', blocks: [
      { type: 'code', lang: 'yaml', code: `spec:
  topologySpreadConstraints:
    - maxSkew: 1
      topologyKey: topology.kubernetes.io/zone
      whenUnsatisfiable: DoNotSchedule
      labelSelector:
        matchLabels: { app: api }
    - maxSkew: 1
      topologyKey: kubernetes.io/hostname
      whenUnsatisfiable: ScheduleAnyway
      labelSelector:
        matchLabels: { app: api }
  affinity:
    nodeAffinity:
      requiredDuringSchedulingIgnoredDuringExecution:
        nodeSelectorTerms:
          - matchExpressions:
              - key: node-role/app
                operator: In
                values: ["true"]
  tolerations:
    - key: dedicated
      operator: Equal
      value: app
      effect: NoSchedule`, explain: [
        { key: 'maxSkew', text: 'Максимальная разница числа Pod между зонами.' },
        { key: 'DoNotSchedule', text: 'Жёсткое правило — Pod останется Pending, если нельзя соблюсти.' },
        { key: 'ScheduleAnyway', text: 'Мягкое — учитывается в скоринге.' },
        { key: 'IgnoredDuringExecution', text: 'Правило проверяется только при планировании; уже работающие Pod не выселяются при смене лейблов ноды.' },
        { key: 'effect: NoSchedule', text: 'Эффекты: `NoSchedule`, `PreferNoSchedule`, `NoExecute` (выселяет уже работающие Pod).' },
      ] },
    ] },
  ],
  commands: [{ title: 'Команды', commands: [
    { cmd: 'kubectl taint nodes gpu-1 dedicated=gpu:NoSchedule', desc: 'Поставить taint (снять — добавить `-` в конце).' },
    { cmd: 'kubectl label nodes gpu-1 node-role/gpu=true', desc: 'Добавить лейбл для affinity.' },
    { cmd: 'kubectl get nodes -L topology.kubernetes.io/zone', desc: 'Показать зону каждой ноды.' },
    { cmd: 'kubectl cordon worker-2 && kubectl uncordon worker-2', desc: 'Запретить/разрешить новые Pod на ноде.' },
  ] }],
  pitfalls: [{ title: 'Все реплики на одной ноде', severity: 'critical', symptom: 'Отказ одной ноды кладёт сервис.', diagnose: ['kubectl get pods -l app=api -o wide'], fix: 'Добавить topologySpreadConstraints по hostname и zone или podAntiAffinity, плюс PDB.' }],
  checklist: [
    'Как управлять тем, на какой ноде запустится Pod?',
    'Что такое taints и tolerations?',
    'Чем nodeSelector отличается от nodeAffinity?',
    'Как разнести реплики приложения по разным нодам и зонам?',
  ],
  docs: [{ title: 'Assigning Pods to Nodes', url: 'https://kubernetes.io/docs/concepts/scheduling-eviction/assign-pod-node/' }, { title: 'Topology Spread Constraints', url: 'https://kubernetes.io/docs/concepts/scheduling-eviction/topology-spread-constraints/' }],
  related: ['scheduler', 'pdb-ha', 'autoscaling'],
}

const rbac: TopicBody = {
  useCases: ['Права для CI/CD: деплой только в свой namespace.', 'Доступ разработчиков: read-only в prod, полный в dev.', 'Права операторов и контроллеров через ServiceAccount.'],
  sections: [
    { id: 'model', title: 'Модель RBAC', blocks: [
      { type: 'table', head: ['Объект', 'Область', 'Содержит'], rows: [['Role', 'namespace', 'Правила: apiGroups × resources × verbs'], ['ClusterRole', 'кластер', 'Правила для cluster-scoped ресурсов или шаблон для многих namespace'], ['RoleBinding', 'namespace', 'Кому (subjects) выдать Role/ClusterRole в этом namespace'], ['ClusterRoleBinding', 'кластер', 'Выдать ClusterRole во всём кластере']] },
      { type: 'p', text: 'RBAC — только **разрешающий**: запретить что-то явно нельзя. Субъекты — User, Group (из сертификата/OIDC) и ServiceAccount.' },
    ] },
    { id: 'yaml', title: 'ServiceAccount для CI', blocks: [
      { type: 'code', lang: 'yaml', code: `apiVersion: v1
kind: ServiceAccount
metadata:
  name: deployer
  namespace: shop
---
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: deployer
  namespace: shop
rules:
  - apiGroups: ["apps"]
    resources: ["deployments"]
    verbs: ["get", "list", "watch", "patch", "update"]
  - apiGroups: [""]
    resources: ["pods", "pods/log"]
    verbs: ["get", "list"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: deployer
  namespace: shop
subjects:
  - kind: ServiceAccount
    name: deployer
    namespace: shop
roleRef:
  kind: Role
  name: deployer
  apiGroup: rbac.authorization.k8s.io`, explain: [
        { key: 'apiGroups: [""]', text: 'Пустая строка = core-группа (pods, services, secrets).' },
        { key: 'pods/log', text: 'Подресурсы указываются отдельно: `pods/exec`, `pods/log`, `deployments/scale`.' },
        { key: 'roleRef', text: 'Неизменяемое поле — для смены роли пересоздайте binding.' },
      ] },
      { type: 'callout', tone: 'danger', text: 'Опасные права: `secrets` get/list, `pods/exec`, создание Pod (можно примонтировать любой Secret или hostPath), `escalate`/`bind`/`impersonate`, wildcard `*`. Права на создание Pod в namespace ≈ доступ ко всем его секретам.' },
    ] },
  ],
  commands: [{ title: 'Аудит прав', commands: [
    { cmd: 'kubectl auth can-i --list --as=system:serviceaccount:shop:deployer -n shop', desc: 'Все права ServiceAccount.' },
    { cmd: 'kubectl auth can-i get secrets -n prod --as=alice --as-group=devs', desc: 'Проверка конкретного действия.' },
    { cmd: 'kubectl create token deployer -n shop --duration=1h', desc: 'Короткоживущий токен для SA (вместо long-lived Secret).' },
    { cmd: 'kubectl get rolebindings,clusterrolebindings -A -o wide | grep deployer', desc: 'Где выданы права.' },
  ] }],
  pitfalls: [{ title: 'Forbidden у приложения', severity: 'warn', symptom: '`User "system:serviceaccount:prod:default" cannot list pods`.', diagnose: ['kubectl get pod api -o jsonpath={.spec.serviceAccountName}', 'kubectl auth can-i list pods --as=system:serviceaccount:prod:default -n prod'], fix: 'Создать отдельный SA, Role с минимальными правами и RoleBinding; указать `serviceAccountName` в Pod.' }],
  checklist: [
    'Что такое RBAC в Kubernetes?',
    'Чем Role отличается от ClusterRole, а RoleBinding — от ClusterRoleBinding?',
    'Что такое ServiceAccount и зачем он Pod-у?',
    'Как выдать CI-пайплайну минимальные права для деплоя?',
    'Чем RBAC отличается от ABAC?',
  ],
  docs: [{ title: 'RBAC Authorization', url: 'https://kubernetes.io/docs/reference/access-authn-authz/rbac/' }, { title: 'RBAC good practices', url: 'https://kubernetes.io/docs/concepts/security/rbac-good-practices/' }],
  related: ['api-server', 'pod-security', 'configmap-secret', 'ci-pipeline'],
}

const podSecurity: TopicBody = {
  useCases: ['Снижение последствий взлома приложения: без root и capabilities побег из контейнера сильно сложнее.', 'Политики на уровне namespace: запрет privileged-контейнеров для команд.', 'Соответствие стандартам (CIS Benchmark, NSA hardening guide).'],
  sections: [
    { id: 'ctx', title: 'securityContext', blocks: [
      { type: 'code', lang: 'yaml', code: `spec:
  securityContext:
    runAsNonRoot: true
    runAsUser: 10001
    fsGroup: 10001
    seccompProfile: { type: RuntimeDefault }
  containers:
    - name: api
      securityContext:
        allowPrivilegeEscalation: false
        readOnlyRootFilesystem: true
        privileged: false
        capabilities:
          drop: ["ALL"]
          add: ["NET_BIND_SERVICE"]`, explain: [
        { key: 'runAsNonRoot', text: 'Отказ в запуске, если образ хочет работать от UID 0.' },
        { key: 'seccompProfile', text: 'Фильтр системных вызовов по умолчанию от runtime.' },
        { key: 'allowPrivilegeEscalation', text: 'Запрет setuid-бинарникам повышать права.' },
        { key: 'NET_BIND_SERVICE', text: 'Единственная добавленная capability — слушать порты < 1024.' },
      ] },
    ] },
    { id: 'psa', title: 'Pod Security Admission', blocks: [
      { type: 'p', text: 'Встроенный admission-контроллер (заменил удалённый в 1.25 PodSecurityPolicy). Уровни: **privileged** (без ограничений), **baseline** (запрет очевидно опасного: privileged, hostNetwork, hostPath), **restricted** (best practices: non-root, drop ALL, seccomp).' },
      { type: 'code', lang: 'bash', code: 'kubectl label ns prod \\\n  pod-security.kubernetes.io/enforce=restricted \\\n  pod-security.kubernetes.io/warn=restricted \\\n  pod-security.kubernetes.io/audit=restricted' },
      { type: 'callout', tone: 'tip', text: 'Для гибких политик (запрет `latest`, обязательные лейблы, проверка подписи образов) используют **Kyverno** или **OPA Gatekeeper**; встроенная альтернатива — ValidatingAdmissionPolicy на CEL.' },
    ] },
  ],
  commands: [{ title: 'Команды', commands: [
    { cmd: 'kubectl label --dry-run=server --overwrite ns prod pod-security.kubernetes.io/enforce=restricted', desc: 'Проверить, какие существующие Pod нарушат уровень.' },
    { cmd: 'kubectl exec api -- id', desc: 'Под каким UID реально работает процесс.' },
    { cmd: 'kubectl get pods -A -o jsonpath="{range .items[?(@.spec.containers[*].securityContext.privileged==true)]}{.metadata.namespace}/{.metadata.name}{\\"\\n\\"}{end}"', desc: 'Найти privileged-контейнеры.' },
  ] }],
  pitfalls: [{ title: 'Приложение не стартует с readOnlyRootFilesystem', severity: 'warn', symptom: '`Read-only file system` при записи в /tmp или кэш.', diagnose: ['kubectl logs api --previous'], fix: 'Примонтировать emptyDir в каталоги, куда приложение пишет (/tmp, /var/cache).' }],
  checklist: [
    'Почему контейнер не стоит запускать от root?',
    'Что такое securityContext?',
    'Что такое Pod Security Standards (privileged, baseline, restricted)?',
    'Что пришло на смену PodSecurityPolicy?',
    'Зачем нужны Kyverno или OPA Gatekeeper?',
  ],
  docs: [{ title: 'Pod Security Standards', url: 'https://kubernetes.io/docs/concepts/security/pod-security-standards/' }, { title: 'Security Context', url: 'https://kubernetes.io/docs/tasks/configure-pod-container/security-context/' }],
  related: ['rbac', 'linux-containers', 'dockerfile'],
}

const autoscaling: TopicBody = {
  flow: 'hpa-scale',
  useCases: ['Дневные пики и распродажи: HPA добавляет реплики, Cluster Autoscaler — ноды.', 'Обработчики очередей: масштабирование по длине очереди через KEDA, в том числе до нуля.', 'Подбор requests по факту потребления через VPA в режиме рекомендаций.'],
  sections: [
    { id: 'types', title: 'Три уровня масштабирования', blocks: [
      { type: 'compare', items: [
        { title: 'HPA', subtitle: 'сколько Pod', points: ['CPU, память, custom/external метрики', '`autoscaling/v2`, behavior', 'Требует requests'] },
        { title: 'VPA', subtitle: 'какого размера Pod', points: ['Рекомендует/выставляет requests', 'Режимы Off / Initial / Recreate / InPlaceOrRecreate', 'Не совмещать с HPA по CPU/памяти'] },
        { title: 'Cluster Autoscaler / Karpenter', subtitle: 'сколько нод', points: ['Реагирует на Pending Pod', 'Удаляет недогруженные ноды', 'Уважает PDB'] },
      ] },
      { type: 'code', lang: 'yaml', title: 'HPA с CPU и кастомной метрикой', code: `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: api
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: api
  minReplicas: 3
  maxReplicas: 30
  metrics:
    - type: Resource
      resource:
        name: cpu
        target: { type: Utilization, averageUtilization: 65 }
    - type: Pods
      pods:
        metric: { name: http_requests_per_second }
        target: { type: AverageValue, averageValue: "100" }
  behavior:
    scaleDown:
      stabilizationWindowSeconds: 300
      policies: [{ type: Percent, value: 20, periodSeconds: 60 }]`, explain: [
        { key: 'averageUtilization', text: 'Процент от requests.cpu, а не от ядра ноды.' },
        { key: 'type: Pods', text: 'Кастомная метрика на Pod — через Prometheus Adapter (custom.metrics.k8s.io).' },
        { key: 'stabilizationWindowSeconds', text: 'Окно, в котором берётся максимум рекомендаций — защита от флаппинга.' },
      ] },
      { type: 'callout', tone: 'tip', text: '**KEDA** масштабирует по событиям (Kafka lag, RabbitMQ, Prometheus-запрос, cron) и умеет scale-to-zero, создавая HPA под капотом.' },
    ] },
  ],
  commands: [{ title: 'Команды', commands: [
    { cmd: 'kubectl get hpa -n prod -w', desc: 'TARGETS текущее/целевое и число реплик в реальном времени.' },
    { cmd: 'kubectl describe hpa api -n prod', desc: 'События масштабирования и ошибки получения метрик.' },
    { cmd: 'kubectl autoscale deploy api --cpu-percent=65 --min=3 --max=30', desc: 'Быстро создать HPA.' },
    { cmd: 'kubectl -n kube-system logs deploy/cluster-autoscaler | grep -i "scale-up"', desc: 'Почему CA добавил или не добавил ноду.' },
  ] }],
  pitfalls: [
    { title: 'TARGETS <unknown>', severity: 'warn', symptom: 'HPA не масштабирует.', diagnose: ['kubectl describe hpa api', 'kubectl top pods'], fix: 'Нет metrics-server или у контейнеров не заданы requests.' },
    { title: 'Флаппинг реплик', severity: 'warn', symptom: 'Реплики скачут 3 → 10 → 3.', diagnose: ['kubectl describe hpa api | grep -A20 Events'], fix: 'Настроить behavior и stabilization, исправить долгий старт (новые Pod ещё не Ready и не принимают нагрузку).' },
  ],
  checklist: [
    'Чем HPA, VPA и Cluster Autoscaler отличаются друг от друга?',
    'По каким метрикам может масштабироваться HPA?',
    'Горизонтальное или вертикальное масштабирование — что и когда?',
    'Зачем HPA нужен metrics-server?',
    'Почему HPA не масштабирует, если у контейнера нет requests?',
  ],
  docs: [{ title: 'Horizontal Pod Autoscaling', url: 'https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/' }, { title: 'Node Autoscaling', url: 'https://kubernetes.io/docs/concepts/cluster-administration/node-autoscaling/' }],
  related: ['resources', 'monitoring', 'deployment', 'pdb-ha'],
}

const pdbHa: TopicBody = {
  useCases: ['Обновление и drain нод без даунтайма.', 'Защита кворума (etcd, Kafka, ZooKeeper) от одновременного выселения.', 'Безопасная работа Cluster Autoscaler при scale-down.'],
  sections: [{ id: 'pdb', title: 'PodDisruptionBudget', blocks: [
    { type: 'p', text: 'PDB ограничивает **добровольные** нарушения: drain, удаление ноды автоскейлером, eviction API. От падения ноды PDB не защищает — для этого реплики и распределение по зонам.' },
    { type: 'code', lang: 'yaml', code: `apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: api
spec:
  minAvailable: 2          # или maxUnavailable: 1
  selector:
    matchLabels: { app: api }
  unhealthyPodEvictionPolicy: AlwaysAllow`, explain: [
      { key: 'minAvailable', text: 'Сколько Pod должно остаться доступными. Можно в процентах.' },
      { key: 'unhealthyPodEvictionPolicy', text: '`AlwaysAllow` — не блокировать drain из-за уже нездоровых Pod.' },
    ] },
    { type: 'callout', tone: 'warn', text: '`minAvailable` равный числу реплик (или `maxUnavailable: 0`) блокирует drain навсегда — обновление нод зависнет.' },
    { type: 'list', items: ['Минимум 2–3 реплики + topology spread по зонам.', 'readinessProbe + preStop + обработка SIGTERM.', 'PDB на каждый критичный сервис.', 'Приоритеты (PriorityClass) для критичных компонентов.', 'Control plane: 3 мастера в разных зонах, etcd 3/5 членов.'] },
  ] }],
  commands: [{ title: 'Команды', commands: [
    { cmd: 'kubectl get pdb -A', desc: 'ALLOWED DISRUPTIONS = 0 — drain будет ждать.' },
    { cmd: 'kubectl drain worker-1 --ignore-daemonsets --delete-emptydir-data --timeout=10m', desc: 'Эвакуация ноды с учётом PDB.' },
  ] }],
  pitfalls: [{ title: 'drain висит', severity: 'warn', symptom: '`Cannot evict pod as it would violate the pod\'s disruption budget`.', diagnose: ['kubectl get pdb -A', 'kubectl get pods -l app=api -o wide'], fix: 'Недостаточно реплик или они не Ready; PDB слишком строгий. Временно масштабировать Deployment.' }],
  checklist: [
    'Что такое PodDisruptionBudget?',
    'Как обновить ноды кластера без даунтайма приложений?',
    'Чем voluntary disruption отличается от involuntary?',
    'Что делает приложение в Kubernetes отказоустойчивым?',
  ],
  docs: [{ title: 'Disruptions', url: 'https://kubernetes.io/docs/concepts/workloads/pods/disruptions/' }],
  related: ['scheduling', 'deployment', 'autoscaling'],
}

const monitoring: TopicBody = {
  useCases: ['Алерты на рост ошибок и latency до того, как пожалуются пользователи.', 'Capacity planning: реальное потребление vs requests.', 'SLO и error budget для сервисов.'],
  sections: [
    { id: 'stack', title: 'Стек и pull-модель', blocks: [
      { type: 'p', text: 'Prometheus сам **опрашивает** (scrape) эндпоинты `/metrics`. В Kubernetes стандарт — **kube-prometheus-stack** (Prometheus Operator, Alertmanager, Grafana, node-exporter, kube-state-metrics). Цели описываются CRD **ServiceMonitor/PodMonitor**.' },
      { type: 'table', head: ['Источник', 'Что даёт'], rows: [['node-exporter', 'Метрики ноды: CPU, память, диск, сеть'], ['cAdvisor (kubelet)', 'Метрики контейнеров'], ['kube-state-metrics', 'Состояние объектов: реплики, рестарты, статусы Pod'], ['Приложение', 'Бизнес- и HTTP-метрики (client library)']] },
      { type: 'code', lang: 'yaml', title: 'ServiceMonitor', code: `apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: api
  labels: { release: kube-prometheus-stack }
spec:
  selector:
    matchLabels: { app: api }
  endpoints:
    - port: http
      path: /metrics
      interval: 30s`, explain: [{ key: 'release: kube-prometheus-stack', text: 'Prometheus подхватывает только ServiceMonitor с лейблом из его `serviceMonitorSelector` — частая причина «метрики не собираются».' }] },
    ] },
    { id: 'promql', title: 'PromQL и алерты', blocks: [
      { type: 'code', lang: 'promql', title: 'Golden signals', code: `# Трафик (RPS)
sum(rate(http_requests_total{job="api"}[5m]))

# Ошибки (доля 5xx)
sum(rate(http_requests_total{job="api",code=~"5.."}[5m]))
  / sum(rate(http_requests_total{job="api"}[5m]))

# Latency p99
histogram_quantile(0.99, sum by (le) (rate(http_request_duration_seconds_bucket{job="api"}[5m])))

# Насыщение: память относительно limit
max by (pod) (container_memory_working_set_bytes{container="api"})
  / max by (pod) (kube_pod_container_resource_limits{resource="memory",container="api"})` },
      { type: 'code', lang: 'yaml', title: 'PrometheusRule', code: `apiVersion: monitoring.coreos.com/v1
kind: PrometheusRule
metadata:
  name: api-alerts
  labels: { release: kube-prometheus-stack }
spec:
  groups:
    - name: api
      rules:
        - alert: ApiHighErrorRate
          expr: |
            sum(rate(http_requests_total{job="api",code=~"5.."}[5m]))
              / sum(rate(http_requests_total{job="api"}[5m])) > 0.05
          for: 10m
          labels: { severity: critical }
          annotations:
            summary: "5xx > 5% в api"
            runbook_url: https://wiki.local/runbooks/api-5xx`, explain: [{ key: 'for: 10m', text: 'Условие должно держаться 10 минут — защита от шумных алертов.' }, { key: 'runbook_url', text: 'Каждый алерт должен вести на инструкцию, что делать.' }] },
      { type: 'callout', tone: 'tip', text: 'Метод **RED** для сервисов (Rate, Errors, Duration) и **USE** для ресурсов (Utilization, Saturation, Errors). Алертить по симптомам, видимым пользователю, а не по каждой причине.' },
    ] },
  ],
  commands: [{ title: 'Команды', commands: [
    { cmd: 'kubectl -n monitoring port-forward svc/kube-prometheus-stack-prometheus 9090', desc: 'UI Prometheus: Status → Targets покажет, что скрейпится.' },
    { cmd: 'kubectl get servicemonitors,prometheusrules -A', desc: 'Что описано для Prometheus Operator.' },
    { cmd: 'helm upgrade --install kps prometheus-community/kube-prometheus-stack -n monitoring --create-namespace', desc: 'Установка стека.' },
  ] }],
  pitfalls: [{ title: 'Взрыв кардинальности', severity: 'critical', symptom: 'Prometheus потребляет десятки ГБ памяти, OOM.', diagnose: ['topk(10, count by (__name__)({__name__=~".+"}))'], fix: 'Лейблы с неограниченными значениями (user_id, URL с ID). Удалить их или агрегировать через relabeling.' }],
  checklist: [
    'Как работает Prometheus? Что такое pull-модель и exporter?',
    'Как мониторить Kubernetes-кластер? Что такое node-exporter и kube-state-metrics?',
    'Как написать алерт в Prometheus?',
    'Что такое Grafana и чем она отличается от Kibana?',
    'Какие метрики сервиса вы бы смотрели в первую очередь?',
  ],
  docs: [{ title: 'Prometheus docs', url: 'https://prometheus.io/docs/introduction/overview/' }, { title: 'kube-prometheus-stack', url: 'https://github.com/prometheus-community/helm-charts/tree/main/charts/kube-prometheus-stack' }],
  related: ['logging', 'autoscaling', 'troubleshooting'],
}

const logging: TopicBody = {
  useCases: ['Поиск ошибки по trace_id/request_id во всех сервисах.', 'Хранение логов после удаления Pod (kubectl logs их уже не покажет).', 'Аудит и расследование инцидентов.'],
  sections: [{ id: 'how', title: 'Как собираются логи', blocks: [
    { type: 'steps', items: [
      { title: 'stdout/stderr', text: 'Приложение пишет в стандартные потоки, лучше в JSON.' },
      { title: 'Файлы на ноде', text: 'Runtime сохраняет их в `/var/log/pods/<ns>_<pod>_<uid>/<container>/`; kubelet ротирует (`containerLogMaxSize`).' },
      { title: 'Агент (DaemonSet)', text: 'Fluent Bit / Vector / Grafana Alloy читает файлы, добавляет метаданные Kubernetes.' },
      { title: 'Хранилище', text: 'Loki (индекс только по labels — дёшево) или Elasticsearch/OpenSearch (полнотекстовый индекс).' },
    ] },
    { type: 'code', lang: 'promql', title: 'LogQL (Loki)', code: `{namespace="prod", app="api"} |= "error"
{namespace="prod", app="api"} | json | status >= 500 | line_format "{{.method}} {{.path}} {{.duration}}"
sum by (pod) (rate({namespace="prod", app="api"} |= "panic" [5m]))` },
    { type: 'callout', tone: 'warn', text: 'Не делайте лейблами Loki значения с высокой кардинальностью (request_id, user_id) — ищите их фильтрами `|=` и `| json`.' },
  ] }],
  commands: [{ title: 'Команды', commands: [
    { cmd: 'kubectl logs deploy/api -n prod --since=15m', desc: 'Логи одного Pod Deployment за 15 минут.' },
    { cmd: 'kubectl logs -l app=api --all-containers --max-log-requests=20 --prefix', desc: 'Логи всех реплик.' },
    { cmd: 'stern -n prod api --since 10m', desc: 'stern — tail логов множества Pod с подсветкой.' },
  ] }],
  pitfalls: [{ title: 'Логи пропадают', severity: 'warn', symptom: 'Нет логов за время инцидента.', diagnose: ['kubectl logs -n logging ds/fluent-bit | grep -i error'], fix: 'Ротация на ноде раньше, чем агент прочитал; backpressure агента; лимиты Loki (ingestion rate). Проверить буферы и лимиты.' }],
  checklist: [
    'Куда пишут логи контейнеры и как их собрать?',
    'Какие системы сбора логов вы знаете? Чем Loki отличается от ELK?',
    'Зачем нужны структурированные (JSON) логи?',
    'Как не потерять логи, если хранилище недоступно?',
  ],
  docs: [{ title: 'Logging Architecture', url: 'https://kubernetes.io/docs/concepts/cluster-administration/logging/' }, { title: 'Grafana Loki', url: 'https://grafana.com/docs/loki/latest/' }],
  related: ['monitoring', 'daemonset', 'troubleshooting'],
}

const helm: TopicBody = {
  useCases: ['Установка сторонних компонентов: ingress-nginx, cert-manager, kube-prometheus-stack.', 'Единый чарт приложения с values для dev/stage/prod.', 'Версионирование релизов и откаты.'],
  sections: [
    { id: 'structure', title: 'Структура чарта', blocks: [
      { type: 'code', lang: 'text', code: `charts/api/
├── Chart.yaml          # имя, версия чарта, appVersion, зависимости
├── values.yaml         # значения по умолчанию
├── values.schema.json  # валидация values (опционально)
└── templates/
    ├── _helpers.tpl    # именованные шаблоны (labels, fullname)
    ├── deployment.yaml
    ├── service.yaml
    ├── ingress.yaml
    └── NOTES.txt` },
      { type: 'code', lang: 'yaml', title: 'templates/deployment.yaml (фрагмент)', code: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ include "api.fullname" . }}
  labels: {{- include "api.labels" . | nindent 4 }}
spec:
  {{- if not .Values.autoscaling.enabled }}
  replicas: {{ .Values.replicaCount }}
  {{- end }}
  template:
    metadata:
      annotations:
        checksum/config: {{ include (print $.Template.BasePath "/configmap.yaml") . | sha256sum }}
    spec:
      containers:
        - name: api
          image: "{{ .Values.image.repository }}:{{ .Values.image.tag | default .Chart.AppVersion }}"
          resources: {{- toYaml .Values.resources | nindent 12 }}`, explain: [
        { key: 'include "api.fullname"', text: 'Именованный шаблон из `_helpers.tpl`.' },
        { key: 'if not .Values.autoscaling.enabled', text: 'Не задавать replicas, если включён HPA — иначе каждый upgrade сбросит число реплик.' },
        { key: 'checksum/config', text: 'Хэш ConfigMap в аннотации: при изменении конфига Pod перезапустятся.' },
        { key: 'nindent', text: 'Перевод строки + отступ — главная причина ошибок YAML в шаблонах.' },
      ] },
    ] },
  ],
  commands: [{ title: 'Работа с релизами', commands: [
    { cmd: 'helm upgrade --install api ./charts/api -n prod -f values-prod.yaml --atomic --timeout 5m', desc: 'Идемпотентная установка/обновление; `--atomic` откатит при неудаче.' },
    { cmd: 'helm template api ./charts/api -f values-prod.yaml | kubectl apply --dry-run=server -f -', desc: 'Отрендерить и проверить манифесты сервером без применения.' },
    { cmd: 'helm diff upgrade api ./charts/api -f values-prod.yaml', desc: 'Плагин helm-diff: что изменится.' },
    { cmd: 'helm history api -n prod && helm rollback api 7 -n prod', desc: 'История и откат релиза.' },
    { cmd: 'helm lint ./charts/api && helm get values api -n prod', desc: 'Проверка чарта и текущие values релиза.' },
  ] }],
  pitfalls: [{ title: 'Релиз в pending-upgrade', severity: 'warn', symptom: '`another operation (install/upgrade/rollback) is in progress`.', diagnose: ['helm history api -n prod', 'kubectl get secrets -n prod -l owner=helm'], fix: 'Прерванный upgrade. `helm rollback` на последнюю deployed-ревизию; в CI всегда `--atomic` или `--wait` с таймаутом.' }],
  checklist: [
    'Что такое Helm и зачем он нужен?',
    'Из чего состоит Helm-чарт?',
    'Как задать разные значения для dev и prod?',
    'Как откатить релиз Helm?',
    'Чем Helm отличается от Kustomize?',
  ],
  docs: [{ title: 'Helm docs', url: 'https://helm.sh/docs/' }, { title: 'Chart best practices', url: 'https://helm.sh/docs/chart_best_practices/' }],
  related: ['gitops', 'ci-pipeline', 'configmap-secret'],
}

const gitops: TopicBody = {
  flow: 'gitops-delivery',
  useCases: ['Доставка в десятки кластеров из одного репозитория.', 'Аудит: каждое изменение в production — коммит с автором и review.', 'Восстановление кластера с нуля из Git.'],
  sections: [{ id: 'principles', title: 'Принципы GitOps', blocks: [
    { type: 'list', ordered: true, items: ['**Декларативно**: желаемое состояние описано манифестами.', '**Версионировано**: всё в Git, история и review.', '**Pull-модель**: агент в кластере сам забирает изменения — CI не нужен доступ к кластеру.', '**Непрерывная сверка**: агент постоянно приводит кластер к Git и показывает drift.'] },
    { type: 'compare', items: [{ title: 'Argo CD', points: ['UI и визуализация дерева ресурсов', 'Application / ApplicationSet', 'SSO, RBAC проектов'] }, { title: 'Flux', points: ['Набор контроллеров без UI', 'Kustomization, HelmRelease', 'Тесная интеграция с SOPS'] }] },
    { type: 'code', lang: 'text', title: 'Типичный репозиторий окружений', code: `manifests/
├── apps/
│   └── api/                 # Helm-чарт или kustomize base
├── envs/
│   ├── dev/values.yaml
│   ├── stage/values.yaml
│   └── prod/values.yaml
└── argocd/
    └── applicationset.yaml  # генерирует Application на каждое окружение` },
    { type: 'callout', tone: 'tip', text: 'App of Apps / ApplicationSet позволяют одним объектом описать десятки приложений и кластеров.' },
    { type: 'p', text: '**Плюсы GitOps**: аудит и review каждого изменения, откат через `git revert`, CI не нужен доступ к кластеру, кластер восстанавливается из Git, видно расхождение (drift). **Минусы**: секреты требуют отдельного решения (SOPS, Sealed Secrets, External Secrets), появляются отдельные репозитории манифестов и «коммиты ради деплоя», императивные операции (миграции, ручной hotfix) вписываются в модель с трудом.' },
  ] },
  { id: 'flux', title: 'FluxCD', blocks: [
    { type: 'p', text: '**Flux** — набор контроллеров (GitOps Toolkit), каждый со своей CRD. UI нет — всё делается манифестами и CLI `flux`, статус смотрят через kubectl или Weave GitOps / Capacitor.' },
    { type: 'code', lang: 'yaml', title: 'Источник и применение в Flux', code: `apiVersion: source.toolkit.fluxcd.io/v1
kind: GitRepository
metadata:
  name: manifests
  namespace: flux-system
spec:
  interval: 1m
  url: https://git.example.com/shop/manifests.git
  ref:
    branch: main
---
apiVersion: kustomize.toolkit.fluxcd.io/v1
kind: Kustomization
metadata:
  name: shop-prod
  namespace: flux-system
spec:
  interval: 10m
  sourceRef:
    kind: GitRepository
    name: manifests
  path: ./envs/prod
  prune: true
  decryption:
    provider: sops
    secretRef:
      name: sops-age`, explain: [
      { key: 'kind: GitRepository', text: 'source-controller раз в минуту забирает репозиторий и публикует артефакт для других контроллеров.' },
      { key: 'kind: Kustomization', text: 'kustomize-controller применяет манифесты из `path` и следит за drift. Для чартов есть `HelmRelease` (helm-controller).' },
      { key: 'prune: true', text: 'Удалять из кластера объекты, которые удалили из Git.' },
      { key: 'decryption:', text: 'Встроенная расшифровка SOPS: секреты лежат в Git зашифрованными.' },
    ] },
    { type: 'table', head: ['', 'Argo CD', 'Flux'], rows: [
      ['Интерфейс', 'Веб-UI, дерево ресурсов, SSO', 'CLI и CRD, UI — сторонние'],
      ['Модель', 'Application / ApplicationSet', 'GitRepository + Kustomization / HelmRelease'],
      ['Мультитенантность', 'Projects и RBAC в Argo CD', 'Kubernetes RBAC и namespaces'],
      ['Обновление образов', 'Argo CD Image Updater', 'image-reflector + image-automation контроллеры'],
      ['Кому подходит', 'Командам, которым нужен наглядный UI', 'Тем, кто хочет «чистый Kubernetes» без UI'],
    ] },
  ] }],
  commands: [{ title: 'argocd CLI', commands: [
    { cmd: 'argocd app list', desc: 'Все приложения и статусы Sync/Health.' },
    { cmd: 'argocd app diff shop-api-prod', desc: 'Разница между Git и кластером.' },
    { cmd: 'argocd app sync shop-api-prod --prune', desc: 'Ручная синхронизация.' },
    { cmd: 'argocd app history shop-api-prod', desc: 'История синхронизаций.' },
  ] }],
  pitfalls: [{ title: 'Бесконечный OutOfSync', severity: 'warn', symptom: 'Приложение постоянно OutOfSync сразу после sync.', diagnose: ['argocd app diff shop-api-prod'], fix: 'Поле меняет другой контроллер (HPA → replicas, вебхук добавляет поля). Добавить `ignoreDifferences` или убрать поле из Git; использовать ServerSideApply.' }],
  checklist: [
    'Что такое GitOps? Какие у него плюсы и минусы?',
    'Чем pull-модель GitOps отличается от push-деплоя из CI?',
    'Как работает Argo CD? Что такое sync, prune и self-heal?',
    'Чем Argo CD отличается от FluxCD?',
    'Как откатить релиз в GitOps?',
    'Как хранить секреты в GitOps-репозитории?',
  ],
  docs: [{ title: 'Argo CD', url: 'https://argo-cd.readthedocs.io/' }, { title: 'Flux', url: 'https://fluxcd.io/flux/' }, { title: 'OpenGitOps', url: 'https://opengitops.dev/' }],
  related: ['helm', 'ci-pipeline', 'deployment', 'secrets-management', 'deploy-strategies', 'git'],
}

const troubleshooting: TopicBody = {
  useCases: ['Инцидент в production: быстро сузить круг поиска.', 'Собеседование: «сервис недоступен — ваши действия?»', 'Постмортемы: восстановить хронологию по событиям и метрикам.'],
  sections: [
    { id: 'algo', title: 'Алгоритм: сверху вниз', blocks: [
      { type: 'steps', items: [
        { title: 'Что видит пользователь?', text: 'Код ответа, затронутые эндпоинты, с какого времени. Метрики RED на дашборде.' },
        { title: 'Что менялось?', text: 'Последний деплой (`rollout history`, Argo CD history), изменения конфигов, инфраструктуры.' },
        { title: 'Pod', text: '`kubectl get pods` — статусы, RESTARTS, READY. Затем `describe` → Events, `logs --previous`.' },
        { title: 'Service и сеть', text: 'Есть ли endpoints? Резолвится ли DNS? Пропускают ли NetworkPolicy?' },
        { title: 'Нода', text: 'NotReady, pressure, kubelet и containerd на ноде.' },
        { title: 'Control plane и зависимости', text: 'API Server, etcd, внешняя БД, облачные квоты.' },
      ] },
    ] },
    { id: 'matrix', title: 'Симптом → куда смотреть', blocks: [
      { type: 'table', head: ['Симптом', 'Вероятная причина', 'Команда'], rows: [
        ['Pending', 'requests, taints, affinity, PVC', '`kubectl describe pod` → FailedScheduling'],
        ['ContainerCreating долго', 'CNI, монтирование тома, Secret не найден', '`kubectl get events`'],
        ['ImagePullBackOff', 'Тег, доступ, imagePullSecrets', '`kubectl describe pod`'],
        ['CrashLoopBackOff', 'Ошибка приложения, конфиг, OOM, liveness', '`kubectl logs --previous`'],
        ['Running 0/1', 'readinessProbe', '`describe` → Readiness probe failed'],
        ['503 на Ingress', 'Нет готовых endpoints', '`kubectl get endpointslices`'],
        ['Таймауты между сервисами', 'NetworkPolicy, DNS, CNI', '`kubectl debug` + `nc`/`dig`'],
        ['Медленно, но без ошибок', 'CPU throttling, GC, БД', 'Метрики throttling, latency зависимостей'],
        ['Нода NotReady', 'kubelet, runtime, диск, сеть', '`journalctl -u kubelet`'],
      ] },
      { type: 'code', lang: 'bash', title: 'Набор первых команд', code: `kubectl get pods -n prod -o wide | grep -v Running
kubectl get events -n prod --sort-by=.lastTimestamp | tail -30
kubectl describe pod <pod> -n prod
kubectl logs <pod> -n prod --previous --tail=100
kubectl get endpointslices -n prod -l kubernetes.io/service-name=<svc>
kubectl top pods -n prod --sort-by=cpu
kubectl get nodes && kubectl describe node <node> | grep -A8 Conditions` },
      { type: 'callout', tone: 'tip', text: 'Сначала восстановить сервис (откат, масштабирование), потом искать первопричину. Зафиксируйте хронологию — она понадобится для постмортема.' },
    ] },
  ],
  commands: [{ title: 'Инструменты отладки', commands: [
    { cmd: 'kubectl debug -it <pod> --image=nicolaka/netshoot --target=<container>', desc: 'Сетевые утилиты рядом с процессом приложения.' },
    { cmd: 'kubectl debug node/worker-1 -it --image=ubuntu', desc: 'Shell на ноде (файловая система ноды в /host).' },
    { cmd: 'kubectl run tmp --rm -it --image=busybox:1.36 --restart=Never -- sh', desc: 'Временный Pod для проверки DNS и сети.' },
    { cmd: 'kubectl get pod <pod> -o yaml | less', desc: 'status.conditions, containerStatuses, lastState.' },
  ] }],
  pitfalls: [{ title: 'Починили, но не поняли', severity: 'warn', symptom: 'Перезапуск помог, через неделю всё повторилось.', diagnose: ['kubectl get events -A --sort-by=.lastTimestamp', '# метрики за период инцидента'], fix: 'Сохранять логи упавших экземпляров до перезапуска, писать постмортем, добавлять алерт/дашборд, который показал бы проблему раньше.' }],
  checklist: [
    'Сервис в Kubernetes недоступен — как будете искать причину?',
    'Pod не запускается — с чего начнёте?',
    'Какие команды kubectl вы чаще всего используете для диагностики?',
    'Что важнее при инциденте: найти причину или восстановить сервис?',
    'Как отладить контейнер, в котором нет shell?',
  ],
  lab: { goal: 'провести «game day» — найти 5 поломок в учебном кластере.', steps: ['Неверный тег образа в Deployment.', 'Опечатка в selector Service.', 'Слишком маленький memory limit.', 'default-deny NetworkPolicy без разрешения DNS.', 'Taint на всех нодах без toleration.', 'Для каждой поломки записать: симптом → команда → причина → исправление.'] },
  docs: [{ title: 'Debug Pods', url: 'https://kubernetes.io/docs/tasks/debug/debug-application/debug-pods/' }, { title: 'Debug Services', url: 'https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/' }],
  related: ['pod', 'service', 'kubelet', 'monitoring', 'logging'],
}

export const platform = {
  scheduling,
  rbac,
  'pod-security': podSecurity,
  autoscaling,
  'pdb-ha': pdbHa,
  monitoring,
  logging,
  helm,
  gitops,
  troubleshooting,
}
