import type { TopicBody } from '../../types'

const apiServer: TopicBody = {
  flow: 'kubectl-apply',
  useCases: [
    'Каждое действие в кластере — kubectl, CI/CD, Argo CD, контроллеры, kubelet — это HTTP-запрос к kube-apiserver.',
    'Точка применения политик: RBAC, Pod Security Admission, admission-вебхуки Kyverno/OPA.',
    'Аудит: audit log API Server отвечает на вопрос «кто удалил Deployment в пятницу вечером».',
  ],
  sections: [
    { id: 'role', title: 'Роль в кластере', blocks: [
      { type: 'p', text: 'kube-apiserver — REST API кластера и **единственный компонент, который читает и пишет etcd**. Он stateless, поэтому в HA-кластере работает в нескольких экземплярах за балансировщиком.' },
      { type: 'steps', items: [
        { title: 'Authentication', text: 'Кто вы: клиентский сертификат, bearer-токен ServiceAccount, OIDC (Keycloak, Dex). Результат — user и groups.' },
        { title: 'Authorization', text: 'Можно ли: RBAC проверяет verb + resource + namespace. Ответ 403 Forbidden.' },
        { title: 'Mutating admission', text: 'Изменение объекта: значения по умолчанию, инъекция sidecar, лейблы.' },
        { title: 'Validation', text: 'Проверка схемы объекта (OpenAPI).' },
        { title: 'Validating admission', text: 'Политики: Pod Security Admission, Kyverno, OPA Gatekeeper, ValidatingAdmissionPolicy (CEL).' },
        { title: 'etcd', text: 'Запись, присвоение `resourceVersion`, уведомление watch-клиентов.' },
      ] },
    ] },
    { id: 'watch', title: 'Watch и resourceVersion', blocks: [
      { type: 'p', text: 'Клиенты не опрашивают API, а открывают **watch** — поток событий ADDED/MODIFIED/DELETED. `resourceVersion` используется для optimistic concurrency: если объект изменился между чтением и записью, API вернёт **409 Conflict**.' },
      { type: 'code', lang: 'bash', code: 'kubectl get pods -n prod --watch -o wide\nkubectl get --raw "/api/v1/namespaces/prod/pods?watch=1&resourceVersion=0" | head\nkubectl api-resources --api-group=apps\nkubectl explain deployment.spec.strategy --recursive' },
      { type: 'callout', tone: 'tip', text: '`kubectl ... -v=8` показывает реальные HTTP-запросы kubectl к API — отличный способ понять, что делает команда.' },
    ] },
  ],
  commands: [{ title: 'Диагностика API', commands: [
    { cmd: 'kubectl auth can-i create deployments -n prod --as=system:serviceaccount:ci:deployer', desc: 'Проверить права от имени пользователя или ServiceAccount.' },
    { cmd: 'kubectl get --raw /readyz?verbose', desc: 'Детальные health-проверки API Server.' },
    { cmd: 'kubectl get --raw /metrics | grep apiserver_request_duration', desc: 'Метрики latency запросов.' },
    { cmd: 'kubectl get validatingwebhookconfigurations,mutatingwebhookconfigurations', desc: 'Какие вебхуки участвуют в обработке запросов.' },
  ] }],
  pitfalls: [
    { title: 'Webhook положил кластер', severity: 'critical', symptom: 'Любой apply висит или падает с `failed calling webhook`.', diagnose: ['kubectl get validatingwebhookconfigurations', 'kubectl get pods -n kyverno'], fix: 'Pod вебхука недоступен, а `failurePolicy: Fail`. Восстановить сервис вебхука; исключать kube-system через `namespaceSelector`, задавать `timeoutSeconds`.' },
    { title: '409 Conflict', severity: 'warn', symptom: '`the object has been modified; please apply your changes to the latest version`.', diagnose: ['kubectl get deploy api -o jsonpath={.metadata.resourceVersion}'], fix: 'Два клиента правят один объект (HPA и GitOps, два контроллера). Перечитать и повторить, разделить ответственность за поля (server-side apply).' },
  ],
  checklist: [
    'Что такое kube-apiserver и какую роль он играет в кластере?',
    'Через какие этапы проходит запрос в API Server: аутентификация, авторизация, admission?',
    'Почему с etcd напрямую работает только API Server?',
    'Как проверить, есть ли у пользователя или ServiceAccount права на действие?',
    'Что такое admission controllers и зачем они нужны?',
  ],
  docs: [{ title: 'Controlling Access to the API', url: 'https://kubernetes.io/docs/concepts/security/controlling-access/' }, { title: 'Admission Controllers', url: 'https://kubernetes.io/docs/reference/access-authn-authz/admission-controllers/' }],
  related: ['etcd', 'rbac', 'controller-manager', 'pod-security'],
}

const etcd: TopicBody = {
  useCases: ['Хранение всего состояния кластера: объекты, Secret, статусы, лизы лидеров.', 'Резервное копирование и восстановление кластера после аварии.', 'Источник проблем производительности: медленный диск etcd = медленный API.'],
  sections: [
    { id: 'raft', title: 'Raft и кворум', blocks: [
      { type: 'p', text: 'etcd — распределённое key-value хранилище на алгоритме консенсуса **Raft**. Запись подтверждается, когда её сохранило большинство членов (кворум). Поэтому количество членов — нечётное.' },
      { type: 'table', head: ['Членов', 'Кворум', 'Переживёт отказ'], rows: [['1', '1', '0'], ['3', '2', '1'], ['5', '3', '2'], ['4', '3', '1 — не лучше, чем 3']] },
      { type: 'callout', tone: 'warn', text: 'etcd очень чувствителен к latency диска (fsync). Используйте SSD/NVMe и следите за метрикой `etcd_disk_wal_fsync_duration_seconds` (p99 < 10ms).' },
    ] },
    { id: 'backup', title: 'Бэкап и восстановление', blocks: [
      { type: 'code', lang: 'bash', title: 'Snapshot etcd (kubeadm-кластер)', code: `ETCDCTL_API=3 etcdctl \\
  --endpoints=https://127.0.0.1:2379 \\
  --cacert=/etc/kubernetes/pki/etcd/ca.crt \\
  --cert=/etc/kubernetes/pki/etcd/server.crt \\
  --key=/etc/kubernetes/pki/etcd/server.key \\
  snapshot save /backup/etcd-$(date +%F).db

etcdutl snapshot status /backup/etcd-2026-11-29.db -w table
etcdutl snapshot restore /backup/etcd-2026-11-29.db --data-dir /var/lib/etcd-restore`, explain: [
        { key: 'snapshot save', text: 'Консистентный снимок всего состояния. Делайте по расписанию и храните вне кластера.' },
        { key: 'snapshot restore', text: 'Восстановление в новый data-dir; затем перенастроить static Pod etcd на него.' },
      ] },
      { type: 'callout', tone: 'tip', text: 'Snapshot etcd не содержит данных PV. Для приложений используйте Velero + снапшоты дисков. В managed Kubernetes (EKS, GKE) etcd управляет провайдер.' },
    ] },
  ],
  commands: [{ title: 'Состояние кластера etcd', commands: [
    { cmd: 'etcdctl endpoint health --cluster -w table', desc: 'Здоровье всех членов.' },
    { cmd: 'etcdctl endpoint status --cluster -w table', desc: 'Лидер, размер БД, raft index.' },
    { cmd: 'etcdctl get /registry/deployments/prod/api --keys-only', desc: 'Как Kubernetes хранит объекты (данные в protobuf).' },
    { cmd: 'etcdctl defrag --cluster', desc: 'Дефрагментация после компакции — освобождает место.' },
  ] }],
  pitfalls: [{ title: 'database space exceeded', severity: 'critical', symptom: 'API отвечает ошибкой `mvcc: database space exceeded`, запись невозможна.', diagnose: ['etcdctl endpoint status -w table', 'etcdctl alarm list'], fix: 'Компакция + defrag, затем `etcdctl alarm disarm`. Найти источник: слишком много событий/объектов, большие ConfigMap.' }],
  checklist: [
    'Что такое etcd и что в нём хранится?',
    'Почему в etcd-кластере нечётное число узлов — 3 или 5?',
    'Как сделать бэкап кластера Kubernetes и восстановиться из него?',
    'Зашифрованы ли Secret в etcd?',
  ],
  docs: [{ title: 'Operating etcd clusters', url: 'https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/' }],
  related: ['api-server', 'configmap-secret'],
}

const scheduler: TopicBody = {
  flow: 'kubectl-apply',
  useCases: ['Распределение Pod по нодам с учётом ресурсов, зон и правил.', 'Разведение реплик по зонам доступности для HA.', 'Размещение на специальных нодах: GPU, большие объёмы памяти, spot-инстансы.'],
  sections: [{ id: 'how', title: 'Filter → Score → Bind', blocks: [
    { type: 'p', text: 'Scheduler берёт Pod без `nodeName`, отбрасывает неподходящие ноды (**Filter**), оценивает оставшиеся (**Score**) и записывает решение (**Bind**). Он учитывает **requests**, а не реальное потребление.' },
    { type: 'table', head: ['Плагин', 'Что проверяет'], rows: [
      ['NodeResourcesFit', 'Хватает ли свободных requests CPU/памяти'],
      ['TaintToleration', 'Taints ноды и tolerations Pod'],
      ['NodeAffinity', 'nodeSelector и nodeAffinity'],
      ['InterPodAffinity', 'Притяжение/отталкивание от других Pod'],
      ['PodTopologySpread', 'Равномерность по зонам/нодам'],
      ['VolumeBinding', 'Совместимость PVC с нодой/зоной'],
    ] },
    { type: 'code', lang: 'text', title: 'Типичное событие FailedScheduling', code: '0/5 nodes are available: 2 Insufficient memory, 2 node(s) had untolerated taint {dedicated: gpu}, 1 node(s) didn\'t match pod topology spread constraints.' },
    { type: 'callout', tone: 'info', text: '**Priority и preemption**: Pod с более высоким `priorityClassName` может вытеснить менее приоритетные, если места нет. Системные компоненты используют `system-cluster-critical`.' },
  ] }],
  commands: [{ title: 'Команды', commands: [
    { cmd: 'kubectl get pods --field-selector=status.phase=Pending -A', desc: 'Все неразмещённые Pod.' },
    { cmd: 'kubectl describe pod api | grep -A10 Events', desc: 'Причина FailedScheduling.' },
    { cmd: 'kubectl describe node worker-1 | grep -A10 "Allocated resources"', desc: 'Сколько requests уже занято на ноде.' },
    { cmd: 'kubectl get priorityclasses', desc: 'Классы приоритетов.' },
  ] }],
  pitfalls: [{ title: 'Ноды «пустые», а Pod Pending', severity: 'warn', symptom: '`kubectl top nodes` показывает 20% CPU, но Insufficient cpu.', diagnose: ['kubectl describe nodes | grep -A6 "Allocated resources"'], fix: 'Планирование идёт по requests. Завышенные requests резервируют ресурсы впустую — подберите их по реальному потреблению (VPA recommender, Prometheus).' }],
  checklist: [
    'Как scheduler выбирает ноду для Pod?',
    'Pod висит в Pending — как выяснить почему?',
    'На что смотрит scheduler при размещении: на requests или limits?',
    'Запускает ли scheduler контейнеры сам?',
  ],
  docs: [{ title: 'Kubernetes Scheduler', url: 'https://kubernetes.io/docs/concepts/scheduling-eviction/kube-scheduler/' }],
  related: ['scheduling', 'resources', 'autoscaling'],
}

const controllerManager: TopicBody = {
  useCases: ['Самовосстановление: удалённый Pod пересоздаётся, мёртвая нода помечается NotReady и Pod выселяются.', 'Основа операторов: CloudNativePG, Prometheus Operator, cert-manager работают по тому же принципу.', 'Понимание «почему мой объект не меняется» — всегда вопрос к соответствующему контроллеру.'],
  sections: [{ id: 'loop', title: 'Reconciliation loop', blocks: [
    { type: 'p', text: 'Контроллер — бесконечный цикл: наблюдать текущее состояние, сравнить с желаемым, сделать шаг. kube-controller-manager — один бинарник с десятками контроллеров внутри.' },
    { type: 'diagram', id: 'control-loop' },
    { type: 'table', head: ['Контроллер', 'Что делает'], rows: [
      ['Deployment', 'Создаёт ReplicaSet на каждую версию шаблона, ведёт rollout'],
      ['ReplicaSet', 'Поддерживает число Pod'],
      ['Node lifecycle', 'Помечает ноду NotReady, через ~5 минут выселяет Pod (taint `node.kubernetes.io/unreachable`)'],
      ['EndpointSlice', 'Синхронизирует адреса Ready-Pod для Service'],
      ['Job / CronJob', 'Запуск задач и расписаний'],
      ['Namespace', 'Удаляет все объекты при удалении namespace'],
      ['ServiceAccount / Token', 'Создание SA по умолчанию'],
      ['Garbage collector', 'Удаляет объекты, владелец которых удалён (ownerReferences)'],
    ] },
    { type: 'callout', tone: 'tip', text: 'В HA-режиме работает только один активный экземпляр controller-manager — **leader election** через объект Lease в `kube-system`.' },
    { type: 'p', text: '**Finalizers** — механизм «не удаляй, пока я не закончу»: объект с `metadata.finalizers` получает `deletionTimestamp`, но остаётся, пока контроллер не уберёт finalizer. Частая причина «вечного Terminating» namespace или PVC.' },
  ] }],
  commands: [{ title: 'Команды', commands: [
    { cmd: 'kubectl get lease -n kube-system', desc: 'Кто сейчас лидер controller-manager и scheduler.' },
    { cmd: 'kubectl get pod api -o jsonpath={.metadata.ownerReferences}', desc: 'Кто владелец объекта.' },
    { cmd: "kubectl get ns stuck -o jsonpath='{.spec.finalizers}{.status.conditions}'", desc: 'Почему namespace застрял в Terminating.' },
    { cmd: 'kubectl delete rs api-7c9 --cascade=orphan', desc: 'Удалить владельца, оставив дочерние объекты.' },
  ] }],
  pitfalls: [{ title: 'Namespace вечно Terminating', severity: 'warn', symptom: 'Namespace не удаляется часами.', diagnose: ['kubectl get ns stuck -o yaml', 'kubectl api-resources --verbs=list --namespaced -o name | xargs -n1 kubectl get -n stuck --ignore-not-found'], fix: 'Остались объекты с finalizers, чей контроллер удалён (CRD, недоступный APIService). Восстановить контроллер или осознанно убрать finalizer.' }],
  checklist: [
    'Что такое контроллер и reconciliation loop в Kubernetes?',
    'Какие контроллеры вы знаете? Что делает ReplicaSet-контроллер?',
    'Почему удалённый Pod Deployment-а сразу появляется снова?',
    'Что такое оператор (operator) и зачем он нужен?',
  ],
  docs: [{ title: 'Controllers', url: 'https://kubernetes.io/docs/concepts/architecture/controller/' }, { title: 'Operator pattern', url: 'https://kubernetes.io/docs/concepts/extend-kubernetes/operator/' }],
  related: ['api-server', 'deployment', 'scheduler'],
}

const kubelet: TopicBody = {
  flow: 'kubectl-apply',
  useCases: ['Запуск и перезапуск контейнеров на каждой ноде.', 'Выполнение probes и репорт статусов Pod и ноды.', 'Выселение Pod при нехватке памяти/диска на ноде (node-pressure eviction).'],
  sections: [{ id: 'how', title: 'kubelet, CRI и containerd', blocks: [
    { type: 'p', text: 'kubelet — агент на каждой ноде (systemd-сервис, не Pod). Он получает Pod своей ноды из API, вызывает runtime через **CRI** (gRPC), монтирует тома, выполняет probes и отправляет статусы и heartbeat (Lease).' },
    { type: 'steps', items: [
      { title: 'kubelet', text: 'Решает, что запустить.' },
      { title: 'containerd (CRI)', text: 'Управляет образами и контейнерами. Docker как runtime (dockershim) удалён в 1.24 — образы Docker при этом работают, это OCI.' },
      { title: 'runc (OCI runtime)', text: 'Создаёт процесс в namespaces и cgroups.' },
    ] },
    { type: 'table', head: ['Сигнал', 'Порог по умолчанию', 'Действие'], rows: [['memory.available', '< 100Mi', 'Eviction: сначала BestEffort, затем Burstable сверх requests'], ['nodefs.available', '< 10%', 'Очистка образов, eviction'], ['imagefs.available', '< 15%', 'Сборка мусора образов']] },
  ] }],
  commands: [{ title: 'На ноде', commands: [
    { cmd: 'systemctl status kubelet && journalctl -u kubelet -f', desc: 'Состояние и логи kubelet — первое при NotReady.' },
    { cmd: 'crictl ps -a && crictl logs <container-id>', desc: 'Контейнеры глазами runtime, даже если API недоступен.' },
    { cmd: 'crictl images && crictl rmi --prune', desc: 'Образы на ноде, очистка неиспользуемых.' },
    { cmd: 'kubectl describe node worker-1 | grep -A8 Conditions', desc: 'Ready, MemoryPressure, DiskPressure, PIDPressure.' },
    { cmd: 'kubectl drain worker-1 --ignore-daemonsets --delete-emptydir-data', desc: 'Вывести ноду на обслуживание (уважает PDB).' },
  ] }],
  pitfalls: [{ title: 'Нода NotReady', severity: 'critical', symptom: 'Нода `NotReady`, Pod через ~5 минут выселяются.', diagnose: ['kubectl describe node worker-1', 'journalctl -u kubelet --since "10 min ago"', 'systemctl status containerd'], fix: 'Частые причины: упал kubelet или containerd, истёк сертификат kubelet, кончился диск, сломан CNI, сеть до API Server.' }],
  checklist: [
    'Что делает kubelet на ноде?',
    'Что такое container runtime? Почему Kubernetes отказался от dockershim?',
    'Как безопасно вывести ноду на обслуживание (cordon / drain)?',
    'Нода в статусе NotReady — что будете проверять?',
    'Что такое eviction и какие Pod выселяются первыми?',
  ],
  docs: [{ title: 'kubelet', url: 'https://kubernetes.io/docs/reference/command-line-tools-reference/kubelet/' }, { title: 'Node-pressure Eviction', url: 'https://kubernetes.io/docs/concepts/scheduling-eviction/node-pressure-eviction/' }],
  related: ['pod', 'probes', 'resources', 'linux-containers'],
}

export const architecture = { 'api-server': apiServer, etcd, scheduler, 'controller-manager': controllerManager, kubelet }
