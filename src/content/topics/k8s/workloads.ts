import type { TopicBody } from '../../types'

const pod: TopicBody = {
  flow: 'kubectl-apply',
  useCases: [
    'Любое приложение в Kubernetes работает внутри Pod — напрямую Pod почти не создают, ими управляют Deployment, StatefulSet, DaemonSet и Job.',
    'Sidecar-паттерн: прокси service mesh (Envoy), сборщик логов, агент Vault рядом с приложением в одном Pod.',
    'Init-контейнеры для миграций БД, ожидания зависимостей, загрузки конфигов и сертификатов до старта приложения.',
    'Отладка production: `kubectl debug` добавляет ephemeral-контейнер с инструментами в работающий Pod с distroless-образом.',
  ],
  sections: [
    {
      id: 'what',
      title: 'Что такое Pod',
      blocks: [
        { type: 'p', text: '**Pod** — минимальная единица развёртывания в Kubernetes. Kubernetes управляет не отдельными контейнерами, а Pod, внутри которых один или несколько контейнеров с **общей сетью**, **общими томами** и **общим жизненным циклом**.' },
        { type: 'diagram', id: 'pod-anatomy', caption: 'Нажимайте на элементы — внизу появится описание.' },
        { type: 'list', items: ['У Pod один IP-адрес; контейнеры внутри общаются через `localhost`.', 'Два контейнера одного Pod не могут слушать один и тот же порт.', 'Pod всегда целиком размещается на одной ноде и **никогда не переезжает**: при сбое создаётся новый Pod с новым UID и IP.', 'Pod — эфемерный объект. Стабильность обеспечивают контроллеры (Deployment и др.) и Service.'] },
        { type: 'callout', tone: 'info', text: 'Цепочка владения: `Deployment` → `ReplicaSet` → `Pod`. Но Pod может быть создан и StatefulSet, DaemonSet, Job — или напрямую (только для отладки).' },
      ],
    },
    {
      id: 'containers',
      title: 'Init, Sidecar и Ephemeral контейнеры',
      blocks: [
        { type: 'table', head: ['Тип', 'Когда запускается', 'Для чего'], rows: [
          ['Init', 'До основных, по очереди, должен завершиться с кодом 0', 'Миграции, ожидание БД, генерация конфигов'],
          ['Sidecar', 'Вместе с приложением (с 1.29 — `initContainers` + `restartPolicy: Always`)', 'Логи, прокси, агенты секретов'],
          ['Ephemeral', 'По запросу оператора через `kubectl debug`', 'Отладка работающего Pod'],
        ] },
        { type: 'code', lang: 'yaml', title: 'Init-контейнер ждёт БД, нативный sidecar отправляет логи', code: `spec:
  initContainers:
    - name: wait-for-db
      image: busybox:1.36
      command: ["sh", "-c", "until nc -z postgres 5432; do echo waiting; sleep 2; done"]
    - name: log-shipper          # нативный sidecar (K8s 1.29+)
      image: fluent/fluent-bit:3.1
      restartPolicy: Always
      volumeMounts:
        - name: logs
          mountPath: /var/log/app
  containers:
    - name: api
      image: ghcr.io/shop/api:1.4.2
      volumeMounts:
        - name: logs
          mountPath: /var/log/app
  volumes:
    - name: logs
      emptyDir: {}`, explain: [
          { key: 'initContainers', text: 'Выполняются последовательно до основных контейнеров. Если init падает — Pod в `Init:CrashLoopBackOff`.' },
          { key: 'restartPolicy: Always', text: 'Превращает init-контейнер в sidecar: стартует до приложения и работает всё время жизни Pod, корректно завершается после него.' },
          { key: 'emptyDir', text: 'Временный том на время жизни Pod — общий каталог для приложения и sidecar.' },
        ] },
        { type: 'callout', tone: 'warn', text: 'Ожидание БД в init-контейнере — не замена retry в приложении: база может стать недоступной уже после старта.' },
        { type: 'code', lang: 'bash', title: 'Ephemeral-контейнер для отладки distroless-образа', code: 'kubectl debug -it api-7c9-x81 -n prod \\\n  --image=nicolaka/netshoot \\\n  --target=api -- bash' },
      ],
    },
    {
      id: 'lifecycle',
      title: 'Жизненный цикл и статусы',
      blocks: [
        { type: 'p', text: 'У Pod есть **phase** (`Pending`, `Running`, `Succeeded`, `Failed`, `Unknown`), а то, что вы видите в колонке STATUS `kubectl get pods`, — часто состояние контейнера: `CrashLoopBackOff`, `ImagePullBackOff`, `ContainerCreating` не являются фазами.' },
        { type: 'table', head: ['STATUS', 'Что значит', 'Куда смотреть'], rows: [
          ['`Pending`', 'Не назначен на ноду или ждёт ресурсы', 'Events: `FailedScheduling`, requests, taints, PVC'],
          ['`ContainerCreating`', 'Готовится sandbox, сеть, тома, образ', 'CNI, монтирование PVC/Secret, pull образа'],
          ['`Running`', 'Хотя бы один контейнер запущен', 'Ещё не значит Ready — смотрите колонку READY'],
          ['`CrashLoopBackOff`', 'Контейнер падает, kubelet перезапускает с растущей задержкой', '`logs --previous`, exit code'],
          ['`ImagePullBackOff`', 'Не удаётся скачать образ', 'Имя/тег, imagePullSecrets, доступ к registry'],
          ['`OOMKilled`', 'Превышен memory limit', 'Потребление памяти, limits'],
          ['`Terminating`', 'Pod удаляется', 'finalizers, долгий graceful shutdown'],
        ] },
        { type: 'steps', items: [
          { title: 'kubectl apply → API Server', text: 'Аутентификация, RBAC, admission, запись в etcd.' },
          { title: 'Scheduler', text: 'Фильтрует и оценивает ноды, записывает `nodeName`.' },
          { title: 'kubelet', text: 'Получает Pod своей ноды, готовит тома и секреты.' },
          { title: 'containerd + CNI', text: 'Создаёт sandbox, выдаёт IP, скачивает образ, запускает init и основные контейнеры.' },
          { title: 'Probes', text: 'startup → readiness/liveness.' },
          { title: 'EndpointSlice', text: 'Ready-Pod попадает в endpoints Service и получает трафик.' },
        ] },
        { type: 'callout', tone: 'tip', title: 'restartPolicy ≠ самовосстановление', text: '`restartPolicy` перезапускает **контейнеры** внутри того же Pod на той же ноде. Если удалить Pod или умрёт нода — новый Pod создаст только контроллер (ReplicaSet). Pod, созданный вручную, не воскреснет.' },
      ],
    },
    {
      id: 'yaml',
      title: 'Production-манифест Pod',
      blocks: [
        { type: 'p', text: 'Учебный пример, собирающий ключевые настройки. В реальности это `spec.template` внутри Deployment.' },
        { type: 'code', lang: 'yaml', title: 'pod.yaml', code: `apiVersion: v1
kind: Pod
metadata:
  name: api
  namespace: prod
  labels:
    app: api
spec:
  serviceAccountName: api
  automountServiceAccountToken: false
  securityContext:
    runAsNonRoot: true
    runAsUser: 10001
    fsGroup: 10001
    seccompProfile:
      type: RuntimeDefault
  containers:
    - name: api
      image: ghcr.io/shop/api:1.4.2
      ports:
        - name: http
          containerPort: 8000
      env:
        - name: LOG_LEVEL
          valueFrom:
            configMapKeyRef: { name: api-config, key: LOG_LEVEL }
        - name: DB_PASSWORD
          valueFrom:
            secretKeyRef: { name: api-secret, key: DB_PASSWORD }
      resources:
        requests: { cpu: 250m, memory: 256Mi }
        limits: { memory: 512Mi }
      startupProbe:
        httpGet: { path: /health, port: http }
        periodSeconds: 5
        failureThreshold: 30
      readinessProbe:
        httpGet: { path: /ready, port: http }
        periodSeconds: 5
      livenessProbe:
        httpGet: { path: /health, port: http }
        periodSeconds: 10
        failureThreshold: 3
      securityContext:
        allowPrivilegeEscalation: false
        readOnlyRootFilesystem: true
        capabilities: { drop: ["ALL"] }
      volumeMounts:
        - name: tmp
          mountPath: /tmp
  volumes:
    - name: tmp
      emptyDir: {}`, explain: [
          { key: 'labels', text: 'По лейблам Pod находят Service, Deployment, NetworkPolicy, PDB. Самое важное поле metadata.' },
          { key: 'automountServiceAccountToken', text: 'Не монтировать токен API, если приложению не нужен доступ к Kubernetes API.' },
          { key: 'runAsNonRoot', text: 'Kubelet откажется запускать контейнер от root. Образ должен поддерживать UID 10001.' },
          { key: 'configMapKeyRef', text: 'Значение из ConfigMap. Изменение ConfigMap не перезапускает Pod — env читается только при старте.' },
          { key: 'secretKeyRef', text: 'Значение из Secret. Доступ к Secret ограничивайте RBAC.' },
          { key: 'requests', text: 'Гарантированные ресурсы: по ним Scheduler выбирает ноду, по CPU-requests считает HPA.' },
          { key: 'limits', text: 'Потолок. Память выше limit → OOMKilled. CPU limit часто не ставят, чтобы избежать троттлинга.' },
          { key: 'startupProbe', text: 'Даёт медленному приложению до 30×5 = 150 с на старт; до её успеха liveness не работает.' },
          { key: 'readinessProbe', text: 'Управляет трафиком: не Ready → Pod убирается из EndpointSlice, но не перезапускается.' },
          { key: 'livenessProbe', text: 'Перезапуск зависшего контейнера. Не проверяйте здесь внешние зависимости!' },
          { key: 'readOnlyRootFilesystem', text: 'Корневая ФС только для чтения; для записи — отдельный emptyDir (/tmp).' },
          { key: 'drop: ["ALL"]', text: 'Убирает все Linux capabilities — минимальные привилегии.' },
        ] },
      ],
    },
    {
      id: 'links',
      title: 'Pod, Service и EndpointSlice',
      blocks: [
        { type: 'p', text: 'Service находит Pod по **selector**, а EndpointSlice хранит адреса только **готовых** Pod. Pod с проваленной readiness продолжает работать, но трафик на него не идёт.' },
        { type: 'diagram', id: 'service-routing' },
        { type: 'table', head: ['Компонент', 'Связь с Pod'], rows: [
          ['ReplicaSet', 'Поддерживает нужное число Pod по selector'],
          ['Scheduler', 'Выбирает ноду'],
          ['kubelet', 'Запускает и проверяет контейнеры'],
          ['Service / EndpointSlice', 'Направляют трафик на готовые Pod'],
          ['ConfigMap / Secret', 'Передают настройки и секреты'],
          ['PVC', 'Подключает постоянное хранилище'],
          ['HPA', 'Меняет число реплик контроллера'],
          ['PDB', 'Ограничивает одновременные добровольные выселения'],
        ] },
      ],
    },
  ],
  commands: [
    { title: 'Получение информации', commands: [
      { cmd: 'kubectl get pods -A -o wide', desc: 'Все Pod во всех namespace с IP и нодой.' },
      { cmd: 'kubectl describe pod api -n prod', desc: 'Подробности и **Events** внизу — первое, что смотреть при любой проблеме.' },
      { cmd: 'kubectl get pod api -n prod -o yaml', desc: 'Полный объект, включая `status.conditions` и `containerStatuses`.' },
      { cmd: "kubectl get pod api -o jsonpath='{.status.containerStatuses[0].lastState}'", desc: 'Причина прошлого падения контейнера (exitCode, reason: OOMKilled).' },
      { cmd: 'kubectl get pods -l app=api --show-labels', desc: 'Фильтр по лейблам и вывод всех лейблов.' },
    ] },
    { title: 'Логи и доступ внутрь', commands: [
      { cmd: 'kubectl logs api -c api -n prod --tail=100 -f', desc: 'Логи конкретного контейнера в реальном времени.' },
      { cmd: 'kubectl logs api -c api --previous', desc: 'Логи **упавшего** экземпляра — главное при CrashLoopBackOff.' },
      { cmd: 'kubectl logs -l app=api --all-containers --prefix', desc: 'Логи всех Pod по селектору с префиксом имени.' },
      { cmd: 'kubectl exec -it api -c api -- sh', desc: 'Shell внутри контейнера (если в образе есть sh).' },
      { cmd: 'kubectl debug -it api --image=busybox:1.36 --target=api -- sh', desc: 'Ephemeral-контейнер с инструментами в работающий Pod.' },
      { cmd: 'kubectl port-forward pod/api 8000:8000', desc: 'Пробросить порт Pod на локальную машину.' },
    ] },
    { title: 'События и ресурсы', commands: [
      { cmd: 'kubectl get events -n prod --sort-by=.lastTimestamp', desc: 'События namespace по времени.' },
      { cmd: 'kubectl get events --field-selector involvedObject.name=api', desc: 'События конкретного объекта.' },
      { cmd: 'kubectl top pod -n prod --containers', desc: 'Текущее потребление CPU/памяти (нужен metrics-server).' },
      { cmd: 'kubectl delete pod api -n prod --grace-period=0 --force', desc: 'Принудительное удаление «зависшего» Pod. Осторожно со StatefulSet!' },
    ] },
  ],
  pitfalls: [
    { title: 'CrashLoopBackOff', severity: 'critical', symptom: 'Контейнер постоянно завершается, задержка перезапуска растёт до 5 минут.', diagnose: ['kubectl logs api --previous', 'kubectl describe pod api   # Last State, Exit Code'], fix: 'Exit code 1 — ошибка приложения (конфиг, env, подключение к БД); 137 — SIGKILL (OOM или liveness); 127 — команда не найдена. Проверьте также слишком агрессивную livenessProbe.' },
    { title: 'ImagePullBackOff', severity: 'critical', symptom: 'Pod не стартует, событие `Failed to pull image`.', diagnose: ['kubectl describe pod api | grep -A5 Events', 'kubectl get secret -n prod | grep regcred'], fix: 'Проверить имя и тег образа, `imagePullSecrets`, доступ ноды к registry (сеть/прокси), rate limit Docker Hub.' },
    { title: 'Pending', severity: 'warn', symptom: 'Pod не назначается на ноду.', diagnose: ['kubectl describe pod api   # FailedScheduling', 'kubectl describe nodes | grep -A8 "Allocated resources"'], fix: 'Не хватает requests, taint без toleration, nodeSelector/affinity никому не подходит, PVC в другой зоне или не привязан.' },
    { title: 'OOMKilled', severity: 'critical', symptom: 'Контейнер убит ядром, `reason: OOMKilled`, exit code 137.', diagnose: ['kubectl describe pod api | grep -i -A3 "last state"', 'kubectl top pod api --containers'], fix: 'Проанализировать реальное потребление и пики, утечки памяти; для JVM/Node.js согласовать heap с limit (`-XX:MaxRAMPercentage`, `--max-old-space-size`).' },
    { title: 'Running, но не Ready', severity: 'warn', symptom: '`READY 0/1`, сервис отдаёт 503.', diagnose: ['kubectl describe pod api   # Readiness probe failed', 'kubectl get endpointslices -l kubernetes.io/service-name=api'], fix: 'Проверить путь и порт probe, что приложение слушает 0.0.0.0, доступность зависимостей, таймауты probe.' },
    { title: 'Evicted', severity: 'critical', symptom: 'Pod выселен нодой, статус `Evicted`.', diagnose: ['kubectl describe pod api   # The node was low on resource', 'kubectl describe node worker-1 | grep -i pressure'], fix: 'MemoryPressure/DiskPressure на ноде: ограничить ephemeral-storage, логи, выставить корректные requests (Pod класса BestEffort выселяются первыми).' },
  ],
  checklist: [
    'Объяснить разницу между Pod и контейнером.',
    'Объяснить, почему контейнеры Pod имеют один IP и общий localhost.',
    'Различать Init, Sidecar и Ephemeral контейнеры.',
    'Знать фазы Pod и отличать их от статусов контейнеров.',
    'Понимать разницу между `restartPolicy` и восстановлением через ReplicaSet.',
    'Настраивать requests и limits осознанно.',
    'Настраивать startup, readiness и liveness probes.',
    'Подключать ConfigMap, Secret и volumes.',
    'Понимать связь Pod → Service → EndpointSlice.',
    'Диагностировать CrashLoopBackOff, OOMKilled, ImagePullBackOff.',
    'Уверенно пользоваться `logs`, `exec`, `describe`, `debug`, `events`.',
    'Объяснить, что происходит с Pod при отказе ноды.',
  ],
  lab: {
    goal: 'развернуть приложение, проверить его и намеренно сломать несколько компонентов.',
    steps: [
      'Создать namespace `pod-lab`, ConfigMap и Secret.',
      'Создать Pod с init-контейнером, тремя probes, requests/limits и emptyDir.',
      'Проверить состояние через `kubectl describe` и `kubectl logs`.',
      'Создать Pod с несуществующим тегом образа и получить `ImagePullBackOff` — найти причину в Events.',
      'Поставить `limits.memory: 20Mi` для приложения на Python и исследовать `OOMKilled`.',
      'Сломать readinessProbe (неверный путь) и посмотреть, как Pod исчезает из EndpointSlice.',
      'Подключиться к Pod через `kubectl debug` и проверить DNS: `nslookup kubernetes.default`.',
    ],
  },
  docs: [
    { title: 'Pods', url: 'https://kubernetes.io/docs/concepts/workloads/pods/' },
    { title: 'Pod Lifecycle', url: 'https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/' },
    { title: 'Init Containers', url: 'https://kubernetes.io/docs/concepts/workloads/pods/init-containers/' },
    { title: 'Sidecar Containers', url: 'https://kubernetes.io/docs/concepts/workloads/pods/sidecar-containers/' },
    { title: 'Ephemeral Containers', url: 'https://kubernetes.io/docs/concepts/workloads/pods/ephemeral-containers/' },
  ],
  related: ['deployment', 'probes', 'resources', 'configmap-secret', 'service', 'kubelet'],
}

const deployment: TopicBody = {
  flow: 'rolling-update',
  useCases: [
    'Все stateless-сервисы: API, фронтенд, воркеры очередей.',
    'Безопасные релизы: rolling update без даунтайма и мгновенный откат на прошлую ревизию.',
    'Цель для HPA — горизонтальное масштабирование под нагрузку.',
  ],
  sections: [
    { id: 'how', title: 'Как устроен Deployment', blocks: [
      { type: 'p', text: 'Deployment не управляет Pod напрямую. Для каждой версии `spec.template` он создаёт **ReplicaSet**, а ReplicaSet поддерживает нужное число Pod. Старые ReplicaSet хранятся с `replicas: 0` для отката (`revisionHistoryLimit`).' },
      { type: 'diagram', id: 'rolling-update' },
      { type: 'compare', items: [
        { title: 'RollingUpdate', subtitle: 'по умолчанию', points: ['Постепенная замена Pod', 'Обе версии работают одновременно', 'Нужна обратная совместимость'] },
        { title: 'Recreate', subtitle: 'для особых случаев', points: ['Сначала удалить все старые Pod', 'Даунтайм', 'Когда две версии не могут работать вместе (RWO-том, миграция)'] },
      ] },
    ] },
    { id: 'yaml', title: 'Манифест', blocks: [
      { type: 'code', lang: 'yaml', title: 'deployment.yaml', code: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
  namespace: prod
spec:
  replicas: 3
  revisionHistoryLimit: 5
  minReadySeconds: 10
  progressDeadlineSeconds: 600
  selector:
    matchLabels:
      app: api
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  template:
    metadata:
      labels:
        app: api
    spec:
      terminationGracePeriodSeconds: 30
      containers:
        - name: api
          image: ghcr.io/shop/api:1.5.0
          ports:
            - containerPort: 8000
          readinessProbe:
            httpGet: { path: /ready, port: 8000 }
          lifecycle:
            preStop:
              exec: { command: ["sh", "-c", "sleep 5"] }
          resources:
            requests: { cpu: 250m, memory: 256Mi }
            limits: { memory: 512Mi }`, explain: [
        { key: 'selector', text: 'Неизменяемое поле! Должно совпадать с лейблами template. Изменить можно только пересозданием Deployment.' },
        { key: 'maxSurge', text: 'Сколько Pod сверх replicas можно создать во время обновления.' },
        { key: 'maxUnavailable', text: '0 — всегда не меньше replicas готовых Pod (нужен запас ресурсов).' },
        { key: 'minReadySeconds', text: 'Pod должен быть Ready непрерывно N секунд, чтобы считаться available.' },
        { key: 'progressDeadlineSeconds', text: 'Если rollout не продвигается дольше — condition Progressing=False (видно в rollout status).' },
        { key: 'preStop', text: 'Пауза перед SIGTERM, чтобы Ingress/kube-proxy успели убрать Pod из балансировки.' },
      ] },
    ] },
  ],
  commands: [
    { title: 'Релизы и откаты', commands: [
      { cmd: 'kubectl rollout status deploy/api -n prod --timeout=5m', desc: 'Дождаться завершения rollout — обязательный шаг в CI.' },
      { cmd: 'kubectl rollout history deploy/api', desc: 'История ревизий (с change-cause из аннотации).' },
      { cmd: 'kubectl rollout undo deploy/api --to-revision=3', desc: 'Откат на конкретную ревизию.' },
      { cmd: 'kubectl rollout restart deploy/api', desc: 'Перезапуск всех Pod (например, после обновления Secret).' },
      { cmd: 'kubectl rollout pause deploy/api && kubectl rollout resume deploy/api', desc: 'Пауза для пачки изменений без промежуточных rollout.' },
    ] },
    { title: 'Масштабирование и диагностика', commands: [
      { cmd: 'kubectl scale deploy/api --replicas=5', desc: 'Ручное масштабирование (перезапишет GitOps/HPA при следующей синхронизации).' },
      { cmd: 'kubectl get rs -l app=api', desc: 'ReplicaSet-ы всех версий и их реплики.' },
      { cmd: 'kubectl describe deploy api | grep -A5 Conditions', desc: 'Conditions Available/Progressing — причина застрявшего rollout.' },
    ] },
  ],
  pitfalls: [
    { title: 'Rollout завис', severity: 'warn', symptom: '`rollout status` ждёт бесконечно, новые Pod Pending или не Ready.', diagnose: ['kubectl rollout status deploy/api', 'kubectl get pods -l app=api', 'kubectl describe pod <новый-pod>'], fix: 'Нет ресурсов под maxSurge, падает readiness, ошибка образа. Исправить и/или `rollout undo`.' },
    { title: '502 во время деплоя', severity: 'critical', symptom: 'Короткие всплески ошибок 502/503 при каждом релизе.', diagnose: ['kubectl get deploy api -o yaml | grep -A5 preStop', 'kubectl logs -n ingress-nginx deploy/ingress-nginx-controller | grep 502'], fix: 'Добавить readinessProbe, preStop `sleep`, обработку SIGTERM в приложении, `maxUnavailable: 0`.' },
    { title: 'selector immutable', severity: 'warn', symptom: '`field is immutable` при apply.', diagnose: ['kubectl apply -f deployment.yaml'], fix: 'Selector нельзя менять. Создайте Deployment с новым именем или удалите старый (с `--cascade=orphan`, если нужно сохранить Pod).' },
  ],
  checklist: [
    'Объяснить связь Deployment → ReplicaSet → Pod.',
    'Настроить maxSurge/maxUnavailable под ресурсы кластера.',
    'Выполнить и откатить релиз через `kubectl rollout`.',
    'Понимать, почему изменение `replicas` не создаёт новый ReplicaSet.',
    'Обеспечить zero-downtime: readiness, preStop, SIGTERM.',
    'Знать, когда нужна стратегия Recreate.',
  ],
  lab: { goal: 'выполнить zero-downtime релиз и откат.', steps: ['Развернуть Deployment из 3 реплик и Service.', 'В отдельном терминале запустить цикл `while true; do curl -s -o /dev/null -w "%{http_code}\\n" http://<svc>; done`.', 'Обновить образ без readinessProbe — поймать ошибки.', 'Добавить readinessProbe и preStop, повторить — ошибок нет.', 'Сделать `rollout undo` и проверить `rollout history`.'] },
  docs: [{ title: 'Deployments', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/deployment/' }, { title: 'ReplicaSet', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/replicaset/' }],
  related: ['pod', 'probes', 'autoscaling', 'pdb-ha', 'gitops'],
}

const statefulset: TopicBody = {
  useCases: [
    'Базы данных и кластеры с репликацией: PostgreSQL (Patroni, CloudNativePG), MongoDB, Elasticsearch.',
    'Брокеры и системы с кворумом: Kafka, RabbitMQ, ZooKeeper, etcd.',
    'Любые приложения, которым нужны стабильное имя и собственный диск у каждой реплики.',
  ],
  sections: [
    { id: 'diff', title: 'Чем отличается от Deployment', blocks: [
      { type: 'compare', items: [
        { title: 'Deployment', points: ['Pod взаимозаменяемы, случайные имена', 'Общий PVC или без хранилища', 'Параллельный запуск', 'Любой Pod можно убить'] },
        { title: 'StatefulSet', points: ['Стабильные имена: `db-0`, `db-1`, `db-2`', 'Свой PVC на каждую реплику (`volumeClaimTemplates`)', 'Упорядоченный запуск и удаление (по умолчанию)', 'Стабильное DNS-имя через headless Service'] },
      ] },
      { type: 'p', text: 'DNS-имя реплики: `<pod>.<headless-svc>.<ns>.svc.cluster.local`, например `db-0.db.prod.svc.cluster.local`. Так реплики находят друг друга и лидера.' },
      { type: 'callout', tone: 'warn', text: 'StatefulSet не делает из приложения кластерную БД: репликацию, failover и бэкапы обеспечивает само приложение или **оператор** (CloudNativePG, Strimzi). Для production БД в Kubernetes используйте операторы или managed-сервисы.' },
    ] },
    { id: 'yaml', title: 'Манифест', blocks: [
      { type: 'code', lang: 'yaml', code: `apiVersion: v1
kind: Service
metadata:
  name: db
spec:
  clusterIP: None          # headless
  selector: { app: db }
  ports: [{ port: 5432 }]
---
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: db
spec:
  serviceName: db
  replicas: 3
  podManagementPolicy: OrderedReady
  selector:
    matchLabels: { app: db }
  template:
    metadata:
      labels: { app: db }
    spec:
      containers:
        - name: postgres
          image: postgres:16
          ports: [{ containerPort: 5432 }]
          volumeMounts:
            - name: data
              mountPath: /var/lib/postgresql/data
  volumeClaimTemplates:
    - metadata:
        name: data
      spec:
        accessModes: ["ReadWriteOnce"]
        storageClassName: fast-ssd
        resources:
          requests:
            storage: 20Gi`, explain: [
        { key: 'clusterIP: None', text: 'Headless Service: DNS возвращает IP каждого Pod, а не виртуальный IP.' },
        { key: 'serviceName', text: 'Связывает StatefulSet с headless Service для DNS-имён реплик.' },
        { key: 'podManagementPolicy', text: '`OrderedReady` — по одному по порядку; `Parallel` — все сразу (для систем, которым порядок не важен).' },
        { key: 'volumeClaimTemplates', text: 'Создаёт PVC `data-db-0`, `data-db-1`… PVC **не удаляются** при удалении StatefulSet (настраивается `persistentVolumeClaimRetentionPolicy`).' },
      ] },
    ] },
  ],
  commands: [{ title: 'Работа со StatefulSet', commands: [
    { cmd: 'kubectl get sts,pods,pvc -l app=db', desc: 'StatefulSet, его Pod и PVC вместе.' },
    { cmd: 'kubectl rollout status sts/db', desc: 'Обновление идёт в обратном порядке: db-2 → db-1 → db-0.' },
    { cmd: 'kubectl scale sts/db --replicas=5', desc: 'Масштабирование: новые Pod получают новые PVC.' },
    { cmd: 'kubectl exec -it db-0 -- nslookup db-1.db', desc: 'Проверить стабильные DNS-имена реплик.' },
  ] }],
  pitfalls: [
    { title: 'Pod застрял после падения ноды', severity: 'critical', symptom: 'db-1 Terminating/Unknown, новый db-1 не создаётся.', diagnose: ['kubectl get pod db-1 -o wide', 'kubectl get node'], fix: 'StatefulSet гарантирует «не более одного» Pod с именем — он не создаст замену, пока старый не удалён. Убедившись, что нода мертва, удалите Pod с `--force` или удалите Node.' },
    { title: 'PVC в другой зоне', severity: 'warn', symptom: 'Pod Pending: `volume node affinity conflict`.', diagnose: ['kubectl describe pod db-0', 'kubectl get pv -o wide'], fix: 'Диск привязан к зоне. Используйте StorageClass с `volumeBindingMode: WaitForFirstConsumer` и ноды во всех зонах.' },
  ],
  checklist: ['Объяснить, когда нужен StatefulSet, а когда достаточно Deployment.', 'Объяснить роль headless Service.', 'Понимать жизненный цикл PVC из volumeClaimTemplates.', 'Знать поведение при отказе ноды.', 'Знать, зачем нужны операторы для БД.'],
  docs: [{ title: 'StatefulSets', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/' }],
  related: ['storage', 'service', 'dns', 'pdb-ha'],
}

const daemonset: TopicBody = {
  useCases: ['Сбор логов с каждой ноды: Fluent Bit, Vector, Promtail/Alloy.', 'Метрики нод: node-exporter, агенты Datadog.', 'Сетевые и storage-агенты: Calico/Cilium agent, kube-proxy, CSI node plugin.'],
  sections: [{ id: 'how', title: 'Как работает', blocks: [
    { type: 'p', text: 'DaemonSet гарантирует **один Pod на каждой подходящей ноде**. Новая нода — новый Pod автоматически; нода удалена — Pod удалён. Ограничить набор нод можно через `nodeSelector`/affinity, а запуск на control plane или «тейнтнутых» нодах — через tolerations.' },
    { type: 'code', lang: 'yaml', code: `apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: node-exporter
  namespace: monitoring
spec:
  selector:
    matchLabels: { app: node-exporter }
  updateStrategy:
    type: RollingUpdate
    rollingUpdate: { maxUnavailable: 1 }
  template:
    metadata:
      labels: { app: node-exporter }
    spec:
      hostNetwork: true
      hostPID: true
      tolerations:
        - operator: Exists
      containers:
        - name: node-exporter
          image: quay.io/prometheus/node-exporter:v1.8.2
          args: ["--path.rootfs=/host"]
          volumeMounts:
            - { name: root, mountPath: /host, readOnly: true }
          resources:
            requests: { cpu: 50m, memory: 64Mi }
            limits: { memory: 128Mi }
      volumes:
        - name: root
          hostPath: { path: / }`, explain: [
      { key: 'tolerations', text: '`operator: Exists` без key — терпеть любые taints, т.е. запускаться на всех нодах, включая control plane.' },
      { key: 'hostNetwork', text: 'Pod использует сеть ноды — нужно для агентов, которые слушают порт на ноде.' },
      { key: 'hostPath', text: 'Доступ к файловой системе ноды. Опасно — только read-only и только для системных агентов.' },
      { key: 'maxUnavailable: 1', text: 'Обновление по одной ноде за раз.' },
    ] },
    { type: 'callout', tone: 'tip', text: 'Requests DaemonSet умножаются на число нод и «съедают» allocatable каждой ноды — держите их маленькими.' },
  ] }],
  commands: [{ title: 'Команды', commands: [
    { cmd: 'kubectl get ds -A', desc: 'DESIRED = число подходящих нод, READY — сколько работает.' },
    { cmd: 'kubectl rollout status ds/node-exporter -n monitoring', desc: 'Статус обновления по нодам.' },
    { cmd: 'kubectl get pods -l app=node-exporter -o wide', desc: 'На какой ноде какой Pod.' },
  ] }],
  pitfalls: [{ title: 'DESIRED меньше числа нод', severity: 'warn', symptom: 'На части нод агента нет.', diagnose: ['kubectl get nodes -o custom-columns=NAME:.metadata.name,TAINTS:.spec.taints', 'kubectl get ds node-exporter -o yaml | grep -A5 tolerations'], fix: 'Ноды с taint без соответствующей toleration или не подходят под nodeSelector.' }],
  checklist: ['Назвать 3 типичных примера DaemonSet.', 'Запустить DaemonSet на всех нодах, включая control plane.', 'Объяснить риски hostPath и hostNetwork.'],
  docs: [{ title: 'DaemonSet', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/daemonset/' }],
  related: ['logging', 'monitoring', 'scheduling'],
}

const jobCronjob: TopicBody = {
  useCases: ['Миграции БД перед релизом (часто как Helm hook или Argo CD PreSync).', 'Ночные бэкапы, очистка данных, генерация отчётов через CronJob.', 'Пакетная обработка: N задач с параллелизмом и индексами (Indexed Job).'],
  sections: [{ id: 'job', title: 'Job и CronJob', blocks: [
    { type: 'p', text: '**Job** создаёт Pod и следит, чтобы нужное число из них завершилось успешно. **CronJob** создаёт Job по расписанию в формате cron.' },
    { type: 'code', lang: 'yaml', code: `apiVersion: batch/v1
kind: CronJob
metadata:
  name: db-backup
spec:
  schedule: "0 3 * * *"
  timeZone: "Europe/Moscow"
  concurrencyPolicy: Forbid
  startingDeadlineSeconds: 300
  successfulJobsHistoryLimit: 3
  failedJobsHistoryLimit: 3
  jobTemplate:
    spec:
      backoffLimit: 2
      activeDeadlineSeconds: 3600
      ttlSecondsAfterFinished: 86400
      template:
        spec:
          restartPolicy: Never
          containers:
            - name: backup
              image: ghcr.io/shop/pg-backup:1.2
              envFrom:
                - secretRef: { name: backup-creds }`, explain: [
      { key: 'concurrencyPolicy', text: '`Forbid` — не запускать новый, пока работает предыдущий. `Replace` — убить старый. `Allow` — по умолчанию, параллельно.' },
      { key: 'startingDeadlineSeconds', text: 'Если пропустили время запуска (контроллер был недоступен) более чем на N секунд — пропустить.' },
      { key: 'backoffLimit', text: 'Сколько раз повторять неудачные Pod до статуса Failed.' },
      { key: 'activeDeadlineSeconds', text: 'Жёсткий таймаут всей Job.' },
      { key: 'ttlSecondsAfterFinished', text: 'Автоудаление завершённой Job и её Pod.' },
      { key: 'restartPolicy: Never', text: 'Для Job разрешены только `Never` и `OnFailure`.' },
    ] },
    { type: 'callout', tone: 'warn', text: 'Задача должна быть **идемпотентной**: Kubernetes может запустить Pod повторно (сбой ноды, backoff), а CronJob в редких случаях — создать Job дважды.' },
  ] }],
  commands: [{ title: 'Команды', commands: [
    { cmd: 'kubectl create job --from=cronjob/db-backup backup-manual', desc: 'Запустить CronJob вручную прямо сейчас.' },
    { cmd: 'kubectl get jobs,cronjobs -n prod', desc: 'Состояние задач и расписаний.' },
    { cmd: 'kubectl logs job/backup-manual', desc: 'Логи Pod задачи.' },
    { cmd: 'kubectl wait --for=condition=complete job/migrate --timeout=300s', desc: 'Дождаться завершения Job в CI.' },
  ] }],
  pitfalls: [{ title: 'Job бесконечно перезапускается', severity: 'warn', symptom: 'Много Failed Pod, задача не завершается.', diagnose: ['kubectl describe job migrate', 'kubectl logs -l job-name=migrate --tail=50'], fix: 'Ограничить `backoffLimit` и `activeDeadlineSeconds`, исправить ошибку в задаче.' }],
  checklist: ['Объяснить разницу backoffLimit и activeDeadlineSeconds.', 'Выбрать concurrencyPolicy для бэкапа.', 'Запустить CronJob вручную.', 'Сделать задачу идемпотентной.'],
  docs: [{ title: 'Jobs', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/job/' }, { title: 'CronJob', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/' }],
  related: ['pod', 'helm', 'gitops'],
}

export const workloads = { pod, deployment, statefulset, daemonset, 'job-cronjob': jobCronjob }
