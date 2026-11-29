import type { Flow } from '../types'

export const kubectlApply: Flow = {
  id: 'kubectl-apply',
  title: 'kubectl apply → Pod Running',
  summary: 'Что происходит между вводом команды и запущенным контейнером. Ни один компонент не вызывает другой напрямую — все общаются через API Server и watch.',
  section: 'k8s-architecture',
  level: 'middle',
  actors: [
    { id: 'kubectl', label: 'kubectl', sub: 'ваш терминал', kind: 'client', x: 110, y: 90 },
    { id: 'api', label: 'kube-apiserver', sub: 'control plane', kind: 'control', x: 430, y: 90, topic: 'api-server' },
    { id: 'etcd', label: 'etcd', sub: 'состояние', kind: 'store', x: 790, y: 90, topic: 'etcd' },
    { id: 'dc', label: 'Deployment ctrl', sub: 'controller-manager', kind: 'control', x: 130, y: 285, topic: 'controller-manager' },
    { id: 'rsc', label: 'ReplicaSet ctrl', sub: 'controller-manager', kind: 'control', x: 430, y: 285, topic: 'deployment' },
    { id: 'sched', label: 'kube-scheduler', sub: 'выбор ноды', kind: 'control', x: 790, y: 285, topic: 'scheduler' },
    { id: 'kubelet', label: 'kubelet', sub: 'worker-2', kind: 'node', x: 130, y: 475, topic: 'kubelet' },
    { id: 'ctrd', label: 'containerd', sub: 'CRI runtime', kind: 'runtime', x: 400, y: 475, topic: 'linux-containers' },
    { id: 'cni', label: 'CNI', sub: 'Calico / Cilium', kind: 'net', x: 640, y: 475, topic: 'network-policy' },
    { id: 'reg', label: 'Registry', sub: 'ghcr.io', kind: 'external', x: 870, y: 475, topic: 'docker-basics' },
  ],
  steps: [
    {
      from: 'kubectl', to: 'api', kind: 'request', label: 'PATCH deployments/api',
      title: 'kubectl отправляет манифест в API',
      text: 'kubectl читает `~/.kube/config` (адрес API, сертификат или токен), превращает YAML в JSON и отправляет HTTPS-запрос. При `kubectl apply` по умолчанию это client-side apply: kubectl сравнивает новый манифест, текущий объект и аннотацию `last-applied-configuration` и шлёт патч. С `--server-side` слияние выполняет сам API Server (поле `managedFields`).',
      payload: { lang: 'bash', code: 'kubectl apply -f deployment.yaml -v=8\n# PATCH https://10.0.0.10:6443/apis/apps/v1/namespaces/prod/deployments/api\n# Content-Type: application/apply-patch+yaml   (для --server-side)\n# Authorization: Bearer eyJhbGciOi…' },
      fields: [
        { name: 'group/version', value: 'apps/v1', note: 'API-группа определяет URL: `/apis/apps/v1/...`' },
        { name: 'namespace', value: 'prod' },
        { name: 'auth', value: 'client cert / OIDC token' },
      ],
    },
    {
      from: 'api', to: 'api', kind: 'internal', label: 'AuthN → AuthZ → Admission',
      title: 'Конвейер обработки запроса в API Server',
      text: 'Запрос проходит цепочку: **аутентификация** (кто вы — сертификат, токен, OIDC) → **авторизация** (RBAC: можно ли вам `patch deployments` в `prod`) → **mutating admission** (вебхуки могут дописать поля: sidecar, лейблы, значения по умолчанию) → **валидация схемы** → **validating admission** (Kyverno/OPA, Pod Security Admission). Любой шаг может вернуть 401/403/422.',
      fields: [
        { name: 'AuthN', value: 'user: alice, groups: [devops]' },
        { name: 'AuthZ', value: 'RBAC allow: patch deployments.apps', note: 'проверить: `kubectl auth can-i patch deploy -n prod`' },
        { name: 'Admission', value: 'MutatingWebhook → ValidatingWebhook', note: 'здесь работают Kyverno, OPA Gatekeeper, Istio sidecar injector' },
      ],
    },
    {
      from: 'api', to: 'etcd', kind: 'request', label: 'PUT /registry/deployments/prod/api',
      title: 'Объект записывается в etcd',
      text: 'Только API Server общается с etcd. Объект сериализуется (protobuf) и пишется по ключу. etcd через Raft подтверждает запись большинством членов кластера и выдаёт новую ревизию — она становится `resourceVersion` объекта. Именно resourceVersion используется для optimistic concurrency и для watch.',
      fields: [
        { name: 'key', value: '/registry/deployments/prod/api' },
        { name: 'resourceVersion', value: '482913' },
        { name: 'quorum', value: '2 из 3 членов etcd' },
      ],
    },
    {
      from: 'api', to: 'kubectl', kind: 'response', label: '200 OK · configured',
      title: 'kubectl получает ответ — но Pod ещё нет!',
      text: 'API Server отвечает сразу после записи в etcd. В этот момент существует только объект Deployment с `spec`, а ReplicaSet и Pod ещё не созданы. Kubernetes декларативен: вы описали желаемое состояние, дальше работают контроллеры. Поэтому в CI после apply нужно ждать `kubectl rollout status`.',
      payload: { lang: 'bash', code: 'deployment.apps/api configured\n\n# Ждём реального результата:\nkubectl rollout status deploy/api -n prod --timeout=120s' },
    },
    {
      from: 'api', to: 'dc', kind: 'watch', label: 'watch: MODIFIED Deployment',
      title: 'Deployment controller узнаёт об изменении',
      text: 'Контроллеры не опрашивают API — они держат долгоживущий **watch** и локальный кэш (informer). Deployment controller видит, что `metadata.generation` увеличился, считает хэш pod template и понимает: нужного ReplicaSet нет.',
      fields: [
        { name: 'event', value: 'MODIFIED' },
        { name: 'generation / observedGeneration', value: '2 / 1', note: 'разница = контроллер ещё не обработал изменение' },
      ],
    },
    {
      from: 'dc', to: 'api', kind: 'request', label: 'POST replicasets',
      title: 'Создаётся ReplicaSet',
      text: 'Deployment controller создаёт ReplicaSet с именем `api-<pod-template-hash>` и `ownerReferences` на Deployment. Этот же хэш станет лейблом всех Pod — так ReplicaSet-ы разных версий не путают «свои» Pod.',
      payload: { lang: 'yaml', code: 'apiVersion: apps/v1\nkind: ReplicaSet\nmetadata:\n  name: api-7c9d8f6b4\n  labels:\n    app: api\n    pod-template-hash: 7c9d8f6b4\n  ownerReferences:\n    - kind: Deployment\n      name: api\n      controller: true\nspec:\n  replicas: 3' },
    },
    {
      from: 'api', to: 'rsc', kind: 'watch', label: 'watch: ADDED ReplicaSet',
      title: 'ReplicaSet controller считает реплики',
      text: 'ReplicaSet controller видит новый объект: желаемо `replicas: 3`, фактически Pod с нужным selector — 0. Разница = 3. Это и есть reconciliation loop: сравнить spec со status и сделать шаг к желаемому.',
      fields: [{ name: 'diff', value: 'desired 3 − actual 0 = create 3' }],
    },
    {
      from: 'rsc', to: 'api', kind: 'request', label: 'POST pods ×3',
      title: 'Создаются Pod без ноды',
      text: 'Pod создаются из шаблона ReplicaSet. У них пустое поле `spec.nodeName` — значит, они ещё никуда не назначены. Статус — `Pending`. Если сейчас выполнить `kubectl get pods`, вы увидите их именно в этом состоянии.',
      payload: { lang: 'bash', code: 'kubectl get pods -n prod\nNAME                   READY   STATUS    NODE\napi-7c9d8f6b4-x81kq    0/1     Pending   <none>\napi-7c9d8f6b4-k2p9d    0/1     Pending   <none>\napi-7c9d8f6b4-7c9mz    0/1     Pending   <none>' },
    },
    {
      from: 'api', to: 'sched', kind: 'watch', label: 'watch: Pod nodeName=""',
      title: 'Scheduler забирает Pod в очередь',
      text: 'kube-scheduler подписан на Pod без `nodeName` с `schedulerName: default-scheduler`. Pod попадает в очередь планирования (с учётом priority).',
    },
    {
      from: 'sched', to: 'sched', kind: 'internal', label: 'Filter → Score',
      title: 'Выбор ноды: фильтрация и оценка',
      text: '**Filter** отбрасывает ноды, куда Pod нельзя поставить: не хватает свободных `requests` CPU/памяти, есть taint без toleration, не совпадает nodeSelector/affinity, PVC привязан к другой зоне. **Score** ранжирует оставшиеся: равномерность загрузки, topology spread, наличие образа. Если подходящих нет — Pod остаётся Pending с событием `FailedScheduling`.',
      fields: [
        { name: 'worker-1', value: 'Filter ✗', note: 'Insufficient cpu' },
        { name: 'worker-2', value: 'Score 87', note: 'выбрана' },
        { name: 'worker-3', value: 'Score 64' },
      ],
    },
    {
      from: 'sched', to: 'api', kind: 'request', label: 'POST pods/binding',
      title: 'Binding: Pod назначен на ноду',
      text: 'Scheduler не запускает контейнеры. Он лишь создаёт объект Binding, и API Server записывает `spec.nodeName: worker-2`. Это единственный результат работы планировщика.',
      payload: { lang: 'json', code: '{\n  "apiVersion": "v1",\n  "kind": "Binding",\n  "metadata": { "name": "api-7c9d8f6b4-x81kq" },\n  "target": { "kind": "Node", "name": "worker-2" }\n}' },
    },
    {
      from: 'api', to: 'kubelet', kind: 'watch', label: 'watch: Pod на worker-2',
      title: 'kubelet получает PodSpec',
      text: 'kubelet каждой ноды следит за Pod со своим `nodeName`. kubelet на worker-2 видит новый Pod и начинает синхронизацию: подготовить volumes, получить Secret/ConfigMap, создать sandbox и контейнеры.',
    },
    {
      from: 'kubelet', to: 'ctrd', kind: 'request', label: 'CRI RunPodSandbox',
      title: 'kubelet просит runtime создать sandbox',
      text: 'kubelet общается с container runtime по gRPC-интерфейсу **CRI**. Первым создаётся sandbox (pause-контейнер), который держит network namespace Pod. Проверить напрямую на ноде можно через `crictl pods`.',
      payload: { lang: 'bash', code: '# на ноде worker-2\nsudo crictl pods --name api-7c9d8f6b4-x81kq\nsudo crictl ps -a | grep api' },
    },
    {
      from: 'ctrd', to: 'cni', kind: 'request', label: 'CNI ADD → IP',
      title: 'CNI настраивает сеть Pod',
      text: 'containerd вызывает CNI-плагин: тот создаёт veth-пару (один конец — `eth0` внутри Pod, другой — на хосте), выдаёт IP из podCIDR ноды через IPAM и прописывает маршруты. Если CNI сломан — Pod висит в `ContainerCreating` с ошибкой `failed to setup network for sandbox`.',
      fields: [
        { name: 'podIP', value: '10.244.2.9' },
        { name: 'interface', value: 'eth0 ↔ cali3f2a…' },
      ],
    },
    {
      from: 'ctrd', to: 'reg', kind: 'request', label: 'pull ghcr.io/shop/api:1.4.2',
      title: 'Скачивание образа',
      text: 'Если образа нет на ноде (или `imagePullPolicy: Always`), containerd скачивает манифест и слои из registry. Для приватного registry нужны `imagePullSecrets`. Ошибки здесь превращаются в `ErrImagePull` → `ImagePullBackOff`.',
      fields: [
        { name: 'imagePullPolicy', value: 'IfNotPresent', note: 'по умолчанию для тегов, кроме `latest`' },
        { name: 'digest', value: 'sha256:9b1e…' },
      ],
    },
    {
      from: 'kubelet', to: 'ctrd', kind: 'request', label: 'CreateContainer · StartContainer',
      title: 'Запуск init-контейнеров и основного контейнера',
      text: 'Сначала по очереди выполняются `initContainers` — каждый должен завершиться с кодом 0. Затем стартуют основные контейнеры. runc создаёт процесс в namespaces Pod и применяет cgroups-лимиты из `resources.limits`.',
    },
    {
      from: 'kubelet', to: 'kubelet', kind: 'internal', label: 'startupProbe → readinessProbe',
      title: 'kubelet проверяет здоровье',
      text: 'Пока startupProbe не прошла, liveness и readiness не выполняются. Затем readinessProbe решает, готов ли Pod принимать трафик. Контейнер уже `Running`, но Pod ещё `0/1 READY`.',
      fields: [
        { name: 'startupProbe', value: 'GET /health → 200', note: 'failureThreshold × periodSeconds = максимум времени на старт' },
        { name: 'readinessProbe', value: 'GET /ready → 200' },
      ],
    },
    {
      from: 'kubelet', to: 'api', kind: 'response', label: 'PATCH pods/status Ready=True',
      title: 'Pod Ready — попадает в EndpointSlice',
      text: 'kubelet обновляет status Pod: фаза `Running`, condition `Ready=True`, podIP. EndpointSlice controller добавляет IP в endpoints Service — с этого момента на Pod идёт трафик. Deployment controller обновляет `status.availableReplicas`, и `kubectl rollout status` завершается.',
      payload: { lang: 'bash', code: 'kubectl get pods -n prod -o wide\nNAME                  READY  STATUS   IP          NODE\napi-7c9d8f6b4-x81kq   1/1    Running  10.244.2.9  worker-2' },
    },
  ],
  takeaways: [
    'Все компоненты общаются только через API Server; etcd видит только он.',
    '`kubectl apply` возвращается после записи в etcd — реальный запуск асинхронный. В CI ждите `kubectl rollout status`.',
    'Контроллеры работают по watch и reconciliation loop: сравнить spec и status, сделать шаг, повторить.',
    'Scheduler только пишет `nodeName`; запускает контейнеры kubelet через CRI → containerd → runc.',
    'Зная цепочку, по статусу Pod сразу понятно, где искать: `Pending` — scheduler/ресурсы, `ContainerCreating` — CNI/volumes/образ, `Running 0/1` — probes.',
  ],
}

export const rollingUpdate: Flow = {
  id: 'rolling-update',
  title: 'Rolling update Deployment',
  summary: 'Как Deployment заменяет версию без даунтайма: новый ReplicaSet, maxSurge/maxUnavailable, readiness и graceful shutdown.',
  section: 'k8s-workloads',
  level: 'middle',
  actors: [
    { id: 'kubectl', label: 'kubectl / CI', sub: 'set image', kind: 'client', x: 110, y: 90 },
    { id: 'api', label: 'kube-apiserver', kind: 'control', x: 430, y: 90, topic: 'api-server' },
    { id: 'dc', label: 'Deployment ctrl', sub: 'controller-manager', kind: 'control', x: 790, y: 90, topic: 'deployment' },
    { id: 'rs1', label: 'ReplicaSet v1', sub: 'api:1.4 · 3 → 0', kind: 'control', x: 250, y: 285, topic: 'deployment' },
    { id: 'rs2', label: 'ReplicaSet v2', sub: 'api:1.5 · 0 → 3', kind: 'control', x: 600, y: 285, topic: 'deployment' },
    { id: 'eps', label: 'EndpointSlice', sub: 'Service api', kind: 'net', x: 880, y: 285, topic: 'service' },
    { id: 'kubelet', label: 'kubelet', sub: 'probes', kind: 'node', x: 130, y: 475, topic: 'kubelet' },
    { id: 'pod2', label: 'Pod v2', sub: 'api-5f8…', kind: 'node', x: 470, y: 475, topic: 'pod' },
    { id: 'pod1', label: 'Pod v1', sub: 'api-7c9…', kind: 'node', x: 800, y: 475, topic: 'pod' },
  ],
  steps: [
    {
      from: 'kubectl', to: 'api', kind: 'request', label: 'PATCH image api:1.5',
      title: 'Меняется pod template',
      text: 'Rolling update запускает **только изменение `spec.template`** (образ, env, лейблы Pod, ресурсы). Изменение `replicas` — это масштабирование, а не rollout. В production образ обычно меняет CI или GitOps, а не руками.',
      payload: { lang: 'bash', code: 'kubectl set image deploy/api api=ghcr.io/shop/api:1.5.0 -n prod\nkubectl annotate deploy/api kubernetes.io/change-cause="release 1.5.0" -n prod' },
    },
    {
      from: 'api', to: 'dc', kind: 'watch', label: 'watch: template changed',
      title: 'Deployment controller начинает rollout',
      text: 'Новый хэш шаблона → нужен новый ReplicaSet. Стратегия по умолчанию — `RollingUpdate` с `maxSurge: 25%` и `maxUnavailable: 25%`. Для 3 реплик это округляется до surge 1 / unavailable 0.',
      payload: { lang: 'yaml', code: 'spec:\n  replicas: 3\n  minReadySeconds: 10\n  revisionHistoryLimit: 5\n  strategy:\n    type: RollingUpdate\n    rollingUpdate:\n      maxSurge: 1\n      maxUnavailable: 0' },
      fields: [
        { name: 'maxSurge', value: '1', note: 'максимум 4 Pod одновременно' },
        { name: 'maxUnavailable', value: '0', note: 'готовых Pod никогда меньше 3' },
      ],
    },
    {
      from: 'dc', to: 'rs2', kind: 'request', label: 'create RS v2 · replicas 1',
      title: 'Новый ReplicaSet получает первую реплику',
      text: 'Создаётся ReplicaSet v2 с `replicas: 1` (в пределах maxSurge). Старый ReplicaSet пока не трогаем: maxUnavailable = 0, а новый Pod ещё не готов.',
    },
    {
      from: 'rs2', to: 'pod2', kind: 'request', label: 'create Pod v2',
      title: 'Создаётся Pod новой версии',
      text: 'Дальше обычный путь: Scheduler → kubelet → containerd (см. сценарий «kubectl apply»). Если на нодах нет места под «лишний» surge-Pod, rollout зависнет с Pending — частая причина при `maxUnavailable: 0` в плотном кластере.',
    },
    {
      from: 'kubelet', to: 'pod2', kind: 'request', label: 'readinessProbe GET /ready',
      title: 'Ждём готовности нового Pod',
      text: 'Пока readiness не прошла, Pod не получает трафик и не считается available. Плюс `minReadySeconds`: Pod должен быть Ready непрерывно 10 секунд — защита от приложений, которые падают через пару секунд после старта.',
      fields: [{ name: 'Ready', value: 'False → True' }],
    },
    {
      from: 'kubelet', to: 'api', kind: 'response', label: 'status Ready=True',
      title: 'Новый Pod готов',
      text: 'kubelet репортит Ready. Теперь готовых Pod: 3 старых + 1 новый = 4.',
    },
    {
      from: 'api', to: 'eps', kind: 'watch', label: '+10.244.2.31 ready',
      title: 'Новый Pod попадает в балансировку',
      text: 'EndpointSlice controller добавляет endpoint нового Pod. Сейчас трафик идёт **на обе версии одновременно** — поэтому API и схема БД должны быть обратно совместимы между соседними версиями.',
    },
    {
      from: 'dc', to: 'rs1', kind: 'request', label: 'scale v1: 3 → 2',
      title: 'Старый ReplicaSet уменьшается',
      text: 'Готовых Pod 4, а нужно минимум 3 — значит, один старый можно убрать. Контроллер уменьшает `replicas` у ReplicaSet v1, и тот удаляет один Pod.',
    },
    {
      from: 'rs1', to: 'pod1', kind: 'request', label: 'delete → Terminating',
      title: 'Старый Pod выводится из балансировки',
      text: 'У Pod появляется `deletionTimestamp`. Параллельно происходят две вещи: EndpointSlice помечает endpoint как `terminating` (трафик перестаёт идти), и kubelet начинает остановку. Эти процессы асинхронны — поэтому нужен preStop-хук.',
      fields: [
        { name: 'endpoint', value: 'ready=false, terminating=true' },
        { name: 'terminationGracePeriodSeconds', value: '30' },
      ],
    },
    {
      from: 'pod1', to: 'pod1', kind: 'internal', label: 'preStop → SIGTERM → exit',
      title: 'Graceful shutdown',
      text: 'kubelet выполняет `preStop` (например, `sleep 5`, чтобы Ingress и kube-proxy успели убрать endpoint), затем шлёт **SIGTERM** процессу PID 1. Приложение должно перестать принимать новые запросы, дообработать текущие и выйти. Через grace period прилетит SIGKILL.',
      payload: { lang: 'yaml', code: 'lifecycle:\n  preStop:\n    exec:\n      command: ["sh", "-c", "sleep 5"]\nterminationGracePeriodSeconds: 30' },
    },
    {
      from: 'dc', to: 'dc', kind: 'internal', label: 'повторить до v2=3, v1=0',
      title: 'Цикл повторяется до конца rollout',
      text: 'Шаги «+1 новый → дождаться Ready → −1 старый» повторяются. В конце ReplicaSet v1 остаётся с `replicas: 0` — он нужен для мгновенного отката. Условие `Progressing` становится `NewReplicaSetAvailable`. Если прогресса нет дольше `progressDeadlineSeconds` (600 с), rollout помечается как failed.',
      payload: { lang: 'bash', code: 'kubectl rollout status deploy/api -n prod\nkubectl get rs -n prod -l app=api\nNAME            DESIRED  CURRENT  READY\napi-5f8b7d9c1   3        3        3\napi-7c9d8f6b4   0        0        0' },
    },
    {
      from: 'kubectl', to: 'api', kind: 'request', label: 'rollout undo',
      title: 'Откат — это обратный rollout',
      text: 'Откат переключает шаблон Deployment на шаблон из старого ReplicaSet и проходит тот же rolling update в обратную сторону. В GitOps откат делается через `git revert`, иначе Argo CD вернёт «сломанную» версию.',
      payload: { lang: 'bash', code: 'kubectl rollout history deploy/api -n prod\nkubectl rollout undo deploy/api -n prod --to-revision=4\nkubectl rollout pause deploy/api -n prod   # заморозить на середине' },
    },
  ],
  takeaways: [
    'Rollout запускает только изменение `spec.template`; ReplicaSet на каждую версию шаблона.',
    '`maxSurge`/`maxUnavailable` определяют скорость и требования к свободным ресурсам.',
    'Без readinessProbe Kubernetes считает Pod готовым сразу — rolling update превращается в даунтайм.',
    'Во время rollout работают обе версии — нужна обратная совместимость API и миграций БД.',
    'preStop + обработка SIGTERM убирают ошибки 502 при удалении Pod.',
  ],
}

export const hpaScale: Flow = {
  id: 'hpa-scale',
  title: 'HPA масштабирует под нагрузкой',
  summary: 'От роста CPU до новой ноды: metrics-server, HPA controller, scale subresource, Pending Pod и Cluster Autoscaler.',
  section: 'k8s-scaling',
  level: 'middle',
  actors: [
    { id: 'users', label: 'Пользователи', sub: 'RPS ×4', kind: 'client', x: 110, y: 90 },
    { id: 'pods', label: 'Pods api ×3', sub: 'request cpu 250m', kind: 'node', x: 390, y: 90, topic: 'pod' },
    { id: 'api', label: 'kube-apiserver', sub: 'aggregation layer', kind: 'control', x: 650, y: 90, topic: 'api-server' },
    { id: 'hpa', label: 'HPA controller', sub: 'controller-manager', kind: 'control', x: 890, y: 90, topic: 'autoscaling' },
    { id: 'kubelet', label: 'kubelet', sub: 'cAdvisor', kind: 'node', x: 390, y: 285, topic: 'kubelet' },
    { id: 'ms', label: 'metrics-server', sub: 'metrics.k8s.io', kind: 'tool', x: 650, y: 285, topic: 'autoscaling' },
    { id: 'deploy', label: 'Deployment api', sub: 'scale 3 → 6', kind: 'control', x: 890, y: 285, topic: 'deployment' },
    { id: 'cloud', label: 'Cloud API', sub: 'node group', kind: 'external', x: 130, y: 475 },
    { id: 'ca', label: 'Cluster Autoscaler', sub: 'или Karpenter', kind: 'control', x: 450, y: 475, topic: 'autoscaling' },
    { id: 'sched', label: 'kube-scheduler', kind: 'control', x: 790, y: 475, topic: 'scheduler' },
  ],
  steps: [
    {
      from: 'users', to: 'pods', kind: 'request', label: 'нагрузка растёт',
      title: 'Растёт потребление CPU',
      text: 'Pod потребляют по 450m при `requests.cpu: 250m` — это 180% от запроса. HPA считает утилизацию **относительно requests**, поэтому без requests HPA по CPU не работает (`<unknown>` в `kubectl get hpa`).',
    },
    {
      from: 'kubelet', to: 'kubelet', kind: 'internal', label: 'читает cgroups',
      title: 'kubelet собирает метрики контейнеров',
      text: 'Встроенный cAdvisor читает потребление CPU/памяти из cgroups каждого контейнера и отдаёт его на эндпоинте `/metrics/resource`.',
    },
    {
      from: 'ms', to: 'kubelet', kind: 'request', label: 'scrape /metrics/resource',
      title: 'metrics-server опрашивает kubelet-ы',
      text: 'metrics-server раз в ~15 секунд забирает метрики со всех нод и держит их **только в памяти** (это не система мониторинга, истории нет). Он регистрирует API `metrics.k8s.io` через aggregation layer API Server — именно его использует `kubectl top`.',
      payload: { lang: 'bash', code: 'kubectl top pods -n prod -l app=api\nNAME                  CPU(cores)  MEMORY(bytes)\napi-5f8b7d9c1-a1b2c   452m        310Mi\napi-5f8b7d9c1-d3e4f   447m        298Mi' },
    },
    {
      from: 'hpa', to: 'api', kind: 'request', label: 'GET metrics.k8s.io pods',
      title: 'HPA запрашивает метрики',
      text: 'Каждые 15 секунд HPA controller запрашивает метрики Pod целевого Deployment. API Server проксирует запрос в metrics-server. Для кастомных метрик (RPS, длина очереди) используется `custom.metrics.k8s.io` через Prometheus Adapter или KEDA.',
    },
    {
      from: 'api', to: 'ms', kind: 'request', label: 'proxy → metrics-server',
      title: 'Aggregation layer',
      text: 'API Server не хранит метрики — он перенаправляет запрос в зарегистрированный APIService. Если metrics-server недоступен, HPA пишет событие `FailedGetResourceMetric`.',
      payload: { lang: 'bash', code: 'kubectl get apiservice v1beta1.metrics.k8s.io\nkubectl describe hpa api -n prod   # события FailedGetResourceMetric' },
    },
    {
      from: 'ms', to: 'hpa', kind: 'response', label: 'avg 180% of request',
      title: 'HPA получает среднюю утилизацию',
      text: 'Ответ — потребление по каждому Pod. HPA усредняет утилизацию (не готовые Pod и Pod без метрик обрабатываются особо, чтобы не раздувать масштаб).',
    },
    {
      from: 'hpa', to: 'hpa', kind: 'internal', label: 'desired = ⌈3 × 180/60⌉ = 9',
      title: 'Расчёт нужного числа реплик',
      text: 'Формула: `desired = ceil(current × currentUtilization / target)`. При target 60% получается 9. Но `behavior.scaleUp` ограничивает скорость — например, не более +100% за 15 секунд, то есть 6. Результат ограничен `maxReplicas`.',
      payload: { lang: 'yaml', code: 'apiVersion: autoscaling/v2\nkind: HorizontalPodAutoscaler\nspec:\n  minReplicas: 3\n  maxReplicas: 20\n  metrics:\n    - type: Resource\n      resource:\n        name: cpu\n        target: { type: Utilization, averageUtilization: 60 }\n  behavior:\n    scaleUp:\n      policies: [{ type: Percent, value: 100, periodSeconds: 15 }]\n    scaleDown:\n      stabilizationWindowSeconds: 300' },
      fields: [
        { name: 'current', value: '3' },
        { name: 'raw desired', value: '9' },
        { name: 'after behavior', value: '6' },
      ],
    },
    {
      from: 'hpa', to: 'deploy', kind: 'request', label: 'PATCH deployments/api/scale',
      title: 'HPA меняет replicas',
      text: 'HPA пишет в subresource `/scale` Deployment: `replicas: 6`. Важно: если `replicas` задан в Git и Argo CD делает self-heal, он будет откатывать изменения HPA — поле `replicas` нужно убирать из манифеста или добавлять в `ignoreDifferences`.',
    },
    {
      from: 'deploy', to: 'sched', kind: 'watch', label: '3 новых Pod Pending',
      title: 'ReplicaSet создаёт Pod — двум хватает места',
      text: 'Новые Pod идут в Scheduler. Два размещаются на существующих нодах, а третьему не хватает свободных requests: `0/3 nodes are available: 3 Insufficient cpu`. Он остаётся Pending с условием `PodScheduled=False, reason=Unschedulable`.',
    },
    {
      from: 'sched', to: 'ca', kind: 'watch', label: 'Unschedulable Pod',
      title: 'Cluster Autoscaler видит неразмещаемый Pod',
      text: 'Cluster Autoscaler следит за Pending-Pod с причиной Unschedulable и симулирует: поместится ли Pod на новую ноду из какой-либо node group (учитывая taints, labels, зоны). CA ориентируется на **requests**, а не на реальную загрузку.',
    },
    {
      from: 'ca', to: 'cloud', kind: 'request', label: 'node group 3 → 4',
      title: 'Заказ новой ноды',
      text: 'CA увеличивает desired capacity группы (ASG, MIG, VMSS). Karpenter работает иначе: сам подбирает тип инстанса под Pending-Pod и создаёт его напрямую. Нода появляется через 1–3 минуты — HPA не мгновенный, поэтому держите запас (`minReplicas`, overprovisioning).',
    },
    {
      from: 'cloud', to: 'api', kind: 'response', label: 'Node worker-4 Ready',
      title: 'Новая нода регистрируется',
      text: 'VM стартует, kubelet регистрирует Node в API, CNI-агент (DaemonSet) поднимается, нода становится `Ready`.',
    },
    {
      from: 'sched', to: 'api', kind: 'request', label: 'bind → worker-4',
      title: 'Pending Pod размещается',
      text: 'Scheduler повторяет попытку и назначает Pod на новую ноду. Через несколько десятков секунд он Ready и принимает трафик — нагрузка распределяется на 6 реплик.',
    },
    {
      from: 'hpa', to: 'hpa', kind: 'internal', label: 'scale down через 5 мин',
      title: 'Обратное масштабирование',
      text: 'Когда нагрузка спадёт, HPA уменьшит реплики не сразу, а после `stabilizationWindowSeconds` (по умолчанию 300 с) — защита от «пилы». Затем CA удалит недогруженную ноду, если все её Pod можно переселить с учётом PDB.',
    },
  ],
  takeaways: [
    'HPA по CPU считает процент от `requests` — без них масштабирование не работает.',
    'metrics-server нужен для HPA и `kubectl top`, но не заменяет Prometheus.',
    'Цепочка HPA → Pending → Cluster Autoscaler → новая нода занимает минуты: закладывайте запас.',
    'HPA и GitOps конфликтуют за поле `replicas` — уберите его из манифеста.',
    '`behavior` управляет скоростью масштабирования в обе стороны.',
  ],
}
