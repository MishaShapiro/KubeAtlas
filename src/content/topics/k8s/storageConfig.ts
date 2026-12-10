import type { TopicBody } from '../../types'

const storage: TopicBody = {
  useCases: ['Базы данных и брокеры в StatefulSet с собственным диском на реплику.', 'Общие файлы для нескольких Pod (RWX: NFS, CephFS, EFS).', 'Динамическое создание облачных дисков (EBS, PD, Azure Disk) по запросу приложения.'],
  sections: [
    { id: 'model', title: 'PV, PVC и StorageClass', blocks: [
      { type: 'steps', items: [
        { title: 'PVC', text: 'Приложение просит: «20Gi, ReadWriteOnce, класс fast-ssd».' },
        { title: 'StorageClass', text: 'Описывает, как создать диск: CSI-провайдер и параметры.' },
        { title: 'CSI-драйвер', text: 'Создаёт диск в облаке/хранилище и PV-объект.' },
        { title: 'Binding', text: 'PVC привязывается к PV один к одному.' },
        { title: 'Mount', text: 'kubelet + CSI node plugin подключают диск к ноде и монтируют в Pod.' },
      ] },
      { type: 'table', head: ['Access mode', 'Значение'], rows: [['`ReadWriteOnce` (RWO)', 'Чтение/запись с одной **ноды**'], ['`ReadWriteOncePod`', 'Только один Pod'], ['`ReadOnlyMany` (ROX)', 'Чтение с многих нод'], ['`ReadWriteMany` (RWX)', 'Запись с многих нод — нужна сетевая ФС']] },
    ] },
    { id: 'yaml', title: 'Манифесты', blocks: [
      { type: 'code', lang: 'yaml', code: `apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: fast-ssd
provisioner: ebs.csi.aws.com
parameters:
  type: gp3
  encrypted: "true"
reclaimPolicy: Retain
allowVolumeExpansion: true
volumeBindingMode: WaitForFirstConsumer
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: data
  namespace: prod
spec:
  accessModes: [ReadWriteOnce]
  storageClassName: fast-ssd
  resources:
    requests:
      storage: 20Gi`, explain: [
        { key: 'provisioner', text: 'CSI-драйвер, который создаёт диски.' },
        { key: 'reclaimPolicy', text: '`Delete` — удалить диск вместе с PVC (по умолчанию!), `Retain` — сохранить. Для важных данных — Retain.' },
        { key: 'allowVolumeExpansion', text: 'Позволяет увеличить размер, изменив `requests.storage` в PVC.' },
        { key: 'WaitForFirstConsumer', text: 'Создавать диск только когда Pod запланирован — в той же зоне, что и нода.' },
      ] },
      { type: 'callout', tone: 'danger', text: 'PVC с `reclaimPolicy: Delete` + `kubectl delete namespace` = безвозвратно удалённые диски. Для production-данных — Retain, бэкапы (Velero, снапшоты CSI) и защита от удаления.' },
    ] },
  ],
  commands: [{ title: 'Команды', commands: [
    { cmd: 'kubectl get sc,pv,pvc -A', desc: 'Классы, тома и заявки.' },
    { cmd: 'kubectl describe pvc data -n prod', desc: 'Статус Bound/Pending и события провижининга.' },
    { cmd: "kubectl patch pvc data -p '{\"spec\":{\"resources\":{\"requests\":{\"storage\":\"40Gi\"}}}}'", desc: 'Увеличить том (если allowVolumeExpansion).' },
    { cmd: 'kubectl get volumeattachments', desc: 'Какой диск к какой ноде подключён.' },
  ] }],
  pitfalls: [
    { title: 'PVC Pending', severity: 'warn', symptom: 'PVC не привязывается, Pod Pending.', diagnose: ['kubectl describe pvc data', 'kubectl get sc'], fix: 'Нет StorageClass по умолчанию, ошибка CSI-драйвера, нет квоты в облаке; при WaitForFirstConsumer PVC ждёт Pod — это нормально.' },
    { title: 'Multi-Attach error', severity: 'critical', symptom: 'Новый Pod не стартует: `Volume is already exclusively attached to one node`.', diagnose: ['kubectl get volumeattachments | grep <pv>', 'kubectl describe pod api'], fix: 'RWO-диск ещё подключён к старой ноде (Pod на мёртвой ноде, rolling update). Для Deployment с RWO используйте `strategy: Recreate` или StatefulSet.' },
  ],
  checklist: [
    'Как сохранить данные, если Pod пересоздаётся?',
    'Что такое PV, PVC и StorageClass? Как они связаны?',
    'Какие access modes бывают (RWO, RWX)?',
    'Что будет с данными после удаления PVC (reclaimPolicy)?',
    'Что такое CSI?',
  ],
  docs: [{ title: 'Persistent Volumes', url: 'https://kubernetes.io/docs/concepts/storage/persistent-volumes/' }, { title: 'Storage Classes', url: 'https://kubernetes.io/docs/concepts/storage/storage-classes/' }],
  related: ['statefulset', 'pod'],
}

const configmapSecret: TopicBody = {
  useCases: ['12-factor: один образ для dev/stage/prod, разная конфигурация через ConfigMap.', 'Пароли БД, API-ключи, TLS-сертификаты — в Secret.', 'Интеграция с Vault / AWS Secrets Manager через External Secrets Operator.'],
  sections: [
    { id: 'usage', title: 'Способы подключения', blocks: [
      { type: 'code', lang: 'yaml', code: `apiVersion: v1
kind: ConfigMap
metadata:
  name: api-config
data:
  LOG_LEVEL: info
  app.yaml: |
    cache:
      ttl: 60s
---
apiVersion: v1
kind: Secret
metadata:
  name: api-secret
type: Opaque
stringData:
  DB_PASSWORD: s3cr3t
---
# в Pod:
spec:
  containers:
    - name: api
      envFrom:
        - configMapRef: { name: api-config }
      env:
        - name: DB_PASSWORD
          valueFrom:
            secretKeyRef: { name: api-secret, key: DB_PASSWORD }
      volumeMounts:
        - name: config
          mountPath: /etc/app
          readOnly: true
  volumes:
    - name: config
      configMap:
        name: api-config
        items:
          - { key: app.yaml, path: app.yaml }`, explain: [
        { key: 'stringData', text: 'Удобно писать значения открытым текстом — API сохранит их в `data` в base64.' },
        { key: 'envFrom', text: 'Все ключи ConfigMap как переменные окружения.' },
        { key: 'secretKeyRef', text: 'Один ключ Secret в переменную.' },
        { key: 'configMap:', text: 'Монтирование файлом. Файлы обновляются автоматически (~1 мин), env — нет.' },
      ] },
      { type: 'compare', items: [
        { title: 'Переменные окружения', points: ['Просто', 'Читаются только при старте', 'Видны в `kubectl describe`, могут утечь в логи/дампы'] },
        { title: 'Файлы (volume)', points: ['Обновляются без рестарта (кроме `subPath`)', 'Приложение должно перечитать файл', 'Лучше для сертификатов и больших конфигов'] },
      ] },
    ] },
    { id: 'security', title: 'Безопасность Secret', blocks: [
      { type: 'callout', tone: 'danger', text: '**base64 — не шифрование.** Любой с правом `get secrets` в namespace видит пароли. Secret в Git в открытом виде — утечка.' },
      { type: 'list', items: ['Включить **encryption at rest** для etcd (EncryptionConfiguration или KMS).', 'Ограничить `get/list secrets` через RBAC — `list` тоже раскрывает содержимое.', 'Хранить секреты во внешнем хранилище: **External Secrets Operator** + Vault/AWS SM, или **Sealed Secrets / SOPS** для GitOps.', 'Перезапускать Pod при ротации секретов в env: `kubectl rollout restart` или Reloader.'] },
      { type: 'code', lang: 'yaml', title: 'ExternalSecret: секрет из Vault', code: `apiVersion: external-secrets.io/v1
kind: ExternalSecret
metadata:
  name: api-secret
spec:
  refreshInterval: 1h
  secretStoreRef:
    kind: ClusterSecretStore
    name: vault
  target:
    name: api-secret
  data:
    - secretKey: DB_PASSWORD
      remoteRef:
        key: prod/api
        property: db_password` },
    ] },
  ],
  commands: [{ title: 'Команды', commands: [
    { cmd: 'kubectl create configmap api-config --from-file=app.yaml --from-literal=LOG_LEVEL=info --dry-run=client -o yaml', desc: 'Сгенерировать манифест ConfigMap.' },
    { cmd: 'kubectl create secret generic api-secret --from-literal=DB_PASSWORD=s3cr3t', desc: 'Создать Secret (не оставляйте в shell history в prod!).' },
    { cmd: "kubectl get secret api-secret -o jsonpath='{.data.DB_PASSWORD}' | base64 -d", desc: 'Прочитать значение — показывает, почему RBAC важен.' },
    { cmd: 'kubectl rollout restart deploy/api', desc: 'Применить новые значения env.' },
  ] }],
  pitfalls: [{ title: 'Конфиг изменили, а приложение не видит', severity: 'warn', symptom: 'После правки ConfigMap поведение не изменилось.', diagnose: ['kubectl exec api -- printenv LOG_LEVEL', 'kubectl get pod api -o yaml | grep -B2 -A3 subPath'], fix: 'env не обновляются без рестарта; `subPath`-монтирование не обновляется никогда. Используйте хэш конфига в аннотации шаблона (Helm `checksum/config`) или Reloader.' }],
  checklist: [
    'Чем ConfigMap отличается от Secret?',
    'Как передать конфигурацию в Pod: через переменные или файлы? В чём разница?',
    'Безопасно ли хранить Secret в Kubernetes? base64 — это шифрование?',
    'Как обновить конфигурацию приложения без пересборки образа?',
    'Как хранить секреты в Git для GitOps?',
  ],
  docs: [{ title: 'ConfigMaps', url: 'https://kubernetes.io/docs/concepts/configuration/configmap/' }, { title: 'Secrets good practices', url: 'https://kubernetes.io/docs/concepts/security/secrets-good-practices/' }],
  related: ['pod', 'rbac', 'helm', 'gitops'],
}

const probes: TopicBody = {
  useCases: ['Zero-downtime деплой: трафик идёт только на готовые Pod.', 'Автоперезапуск зависших процессов (deadlock, исчерпан пул потоков).', 'Защита медленно стартующих приложений (JVM, миграции при старте).'],
  sections: [
    { id: 'types', title: 'Три вида проверок', blocks: [
      { type: 'table', head: ['Probe', 'Если не прошла', 'Вопрос'], rows: [
        ['`startupProbe`', 'Рестарт контейнера после failureThreshold', 'Приложение уже запустилось?'],
        ['`readinessProbe`', 'Pod убирается из EndpointSlice (без рестарта)', 'Готово принимать трафик сейчас?'],
        ['`livenessProbe`', 'Рестарт контейнера', 'Процесс жив и не завис?'],
      ] },
      { type: 'diagram', id: 'service-routing', caption: 'Pod с проваленной readiness остаётся работать, но исключается из балансировки.' },
    ] },
    { id: 'yaml', title: 'Настройка', blocks: [
      { type: 'code', lang: 'yaml', code: `startupProbe:
  httpGet: { path: /health, port: 8000 }
  periodSeconds: 5
  failureThreshold: 24        # до 120 с на старт
readinessProbe:
  httpGet: { path: /ready, port: 8000 }
  periodSeconds: 5
  timeoutSeconds: 2
  failureThreshold: 3
livenessProbe:
  httpGet: { path: /health, port: 8000 }
  periodSeconds: 10
  timeoutSeconds: 3
  failureThreshold: 3`, explain: [
        { key: 'failureThreshold: 24', text: 'startupProbe × periodSeconds = максимальное время старта. Пока она не прошла, liveness/readiness не выполняются.' },
        { key: 'timeoutSeconds', text: 'По умолчанию 1 с — слишком мало для нагруженных приложений.' },
        { key: '/ready', text: 'Readiness может проверять критичные зависимости (БД), но осторожно: упала БД → все Pod не Ready → полный отказ вместо деградации.' },
        { key: '/health', text: 'Liveness проверяет только сам процесс. Никаких внешних зависимостей!' },
      ] },
      { type: 'callout', tone: 'danger', title: 'Каскадный отказ', text: 'Liveness, проверяющая БД: база тормозит → probes не проходят → все Pod перезапускаются → «холодный» старт нагружает базу ещё сильнее. Liveness должна проверять только процесс.' },
      { type: 'p', text: 'Кроме `httpGet` есть `tcpSocket`, `exec` (команда в контейнере, дорого) и `grpc` (стандартный gRPC health protocol).' },
    ] },
  ],
  commands: [{ title: 'Диагностика', commands: [
    { cmd: 'kubectl describe pod api | grep -E "Liveness|Readiness|Startup|Unhealthy"', desc: 'Настройки probes и события провалов.' },
    { cmd: 'kubectl get pods -l app=api -w', desc: 'Наблюдать READY и RESTARTS.' },
    { cmd: 'kubectl exec api -- wget -qO- -T 2 localhost:8000/ready', desc: 'Выполнить probe вручную изнутри.' },
  ] }],
  pitfalls: [
    { title: 'Рестарты под нагрузкой', severity: 'critical', symptom: 'В пик RESTARTS растут, `Liveness probe failed: timeout`.', diagnose: ['kubectl describe pod api | grep Unhealthy', 'kubectl top pod api'], fix: 'Увеличить timeoutSeconds/failureThreshold, вынести health-эндпоинт в отдельный лёгкий поток, проверить CPU-троттлинг.' },
    { title: 'Медленный старт убивается', severity: 'warn', symptom: 'Приложение не успевает стартовать, CrashLoopBackOff.', diagnose: ['kubectl logs api --previous'], fix: 'Добавить startupProbe вместо большого initialDelaySeconds у liveness.' },
  ],
  checklist: [
    'Чем readinessProbe отличается от livenessProbe? А startupProbe?',
    'Что будет, если падает readinessProbe? А livenessProbe?',
    'Почему не стоит проверять базу данных в livenessProbe?',
    'Какие типы проверок бывают (HTTP, TCP, exec)?',
  ],
  docs: [{ title: 'Liveness, Readiness, Startup Probes', url: 'https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/' }],
  related: ['pod', 'service', 'deployment', 'kubelet'],
}

const resources: TopicBody = {
  useCases: ['Плотная и предсказуемая упаковка Pod на нодах.', 'Защита ноды от «прожорливого» приложения (memory limit).', 'Основа HPA и Cluster Autoscaler; квоты для команд через ResourceQuota.'],
  sections: [
    { id: 'requests-limits', title: 'Requests и limits', blocks: [
      { type: 'compare', items: [
        { title: 'requests', subtitle: 'гарантия', points: ['По ним Scheduler выбирает ноду', 'CPU: вес (cpu.weight) при конкуренции', 'База расчёта утилизации HPA'] },
        { title: 'limits', subtitle: 'потолок', points: ['CPU: троттлинг (CFS quota) — процесс замедляется', 'Память: OOMKilled — процесс убивается', 'Не влияют на планирование'] },
      ] },
      { type: 'code', lang: 'yaml', code: `resources:
  requests:
    cpu: 250m        # 0.25 ядра
    memory: 256Mi
  limits:
    memory: 512Mi    # CPU limit не ставим — избегаем троттлинга`, explain: [
        { key: '250m', text: 'милли-ядра: 1000m = 1 vCPU.' },
        { key: 'Mi', text: 'Мебибайты (1024²). `M` — мегабайты (1000²), легко перепутать.' },
        { key: 'CPU limit не ставим', text: 'Распространённая практика: CPU — сжимаемый ресурс, а лимит вызывает троттлинг даже при свободной ноде. Для memory limit обязателен.' },
      ] },
      { type: 'table', head: ['QoS-класс', 'Условие', 'Выселение'], rows: [
        ['Guaranteed', 'requests = limits для CPU и памяти у всех контейнеров', 'Последними'],
        ['Burstable', 'Есть хотя бы один request', 'По превышению requests'],
        ['BestEffort', 'Нет ни requests, ни limits', 'Первыми'],
      ] },
    ] },
    { id: 'quota', title: 'LimitRange и ResourceQuota', blocks: [
      { type: 'code', lang: 'yaml', code: `apiVersion: v1
kind: ResourceQuota
metadata:
  name: team-a
  namespace: team-a
spec:
  hard:
    requests.cpu: "20"
    requests.memory: 64Gi
    limits.memory: 128Gi
    pods: "100"
    persistentvolumeclaims: "20"
---
apiVersion: v1
kind: LimitRange
metadata:
  name: defaults
  namespace: team-a
spec:
  limits:
    - type: Container
      defaultRequest: { cpu: 100m, memory: 128Mi }
      default: { memory: 256Mi }
      max: { memory: 4Gi }`, explain: [
        { key: 'ResourceQuota', text: 'Ограничение суммарных ресурсов namespace. Если квота задана, Pod без requests будут отклоняться.' },
        { key: 'defaultRequest', text: 'LimitRange подставит значения контейнерам, где они не указаны.' },
      ] },
    ] },
  ],
  commands: [{ title: 'Команды', commands: [
    { cmd: 'kubectl top pods -n prod --containers --sort-by=memory', desc: 'Реальное потребление по контейнерам.' },
    { cmd: 'kubectl describe node worker-1 | grep -A12 "Allocated resources"', desc: 'Сумма requests/limits на ноде.' },
    { cmd: "kubectl get pod api -o jsonpath='{.status.qosClass}'", desc: 'QoS-класс Pod.' },
    { cmd: 'kubectl describe resourcequota -n team-a', desc: 'Использование квоты.' },
  ] }],
  pitfalls: [
    { title: 'CPU throttling', severity: 'warn', symptom: 'Высокая latency при невысоком среднем CPU.', diagnose: ['# PromQL', 'rate(container_cpu_cfs_throttled_periods_total[5m]) / rate(container_cpu_cfs_periods_total[5m])'], fix: 'Убрать или поднять CPU limit; для многопоточных рантаймов (Go, JVM) выставить число потоков по CPU (GOMAXPROCS, automaxprocs).' },
    { title: 'OOMKilled', severity: 'critical', symptom: 'Exit code 137, `reason: OOMKilled`.', diagnose: ['kubectl describe pod api | grep -A4 "Last State"', 'kubectl top pod api --containers'], fix: 'Поднять limit по факту пиков, найти утечку, согласовать heap рантайма с limit.' },
  ],
  checklist: [
    'Чем requests отличаются от limits?',
    'Что будет, если контейнер превысит limit по памяти? А по CPU?',
    'Что такое QoS-классы в Kubernetes?',
    'Что такое OOMKilled и как с ним бороться?',
    'Что такое LimitRange и ResourceQuota?',
  ],
  docs: [{ title: 'Resource Management', url: 'https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/' }, { title: 'Pod QoS', url: 'https://kubernetes.io/docs/concepts/workloads/pods/pod-qos/' }],
  related: ['scheduler', 'autoscaling', 'linux-containers', 'monitoring'],
}

export const storageConfig = { storage, 'configmap-secret': configmapSecret, probes, resources }
