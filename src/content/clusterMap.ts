import type { MapItem, MapZone } from './types'

export const ZONES: { id: MapZone; title: string; sub: string }[] = [
  { id: 'delivery', title: 'Delivery', sub: 'Git → CI → Registry → GitOps' },
  { id: 'external', title: 'Внешний трафик', sub: 'Client → LB → Ingress' },
  { id: 'control-plane', title: 'Control Plane', sub: 'Мозг кластера: API, состояние, решения' },
  { id: 'workloads', title: 'Workloads', sub: 'Контроллеры приложений' },
  { id: 'node', title: 'Worker Nodes', sub: 'Где реально работают контейнеры' },
  { id: 'networking', title: 'Networking', sub: 'Адреса, DNS, политики' },
  { id: 'storage', title: 'Storage', sub: 'Данные, переживающие Pod' },
  { id: 'config', title: 'Config', sub: 'Настройки и ресурсы' },
  { id: 'scheduling', title: 'Scheduling', sub: 'Правила размещения' },
  { id: 'security', title: 'Security', sub: 'Кто и что может' },
  { id: 'scaling', title: 'Scaling & HA', sub: 'Нагрузка и отказы' },
  { id: 'observability', title: 'Observability', sub: 'Метрики, логи, алерты' },
]

export const MAP_ITEMS: MapItem[] = [
  // ── Delivery
  { id: 'git', label: 'Git', sub: 'Исходный код и манифесты', zone: 'delivery', section: 'cicd', topic: 'ci-pipeline', description: 'Единый источник правды: код приложения и (в GitOps) desired state кластера. Merge request запускает пайплайн.', links: ['ci', 'argocd'] },
  { id: 'ci', label: 'CI Pipeline', sub: 'build · test · scan', zone: 'delivery', section: 'cicd', topic: 'ci-pipeline', description: 'Собирает образ, гоняет тесты и сканеры уязвимостей, пушит образ в registry и обновляет тег в репозитории манифестов.', links: ['git', 'registry', 'helm'] },
  { id: 'registry', label: 'Registry', sub: 'Harbor · ECR · GHCR', zone: 'delivery', section: 'docker', topic: 'docker-basics', description: 'Хранилище OCI-образов. kubelet через containerd скачивает образ отсюда; приватный registry требует imagePullSecrets.', links: ['ci', 'containerd'] },
  { id: 'helm', label: 'Helm', sub: 'Чарты и values', zone: 'delivery', section: 'k8s-delivery', topic: 'helm', description: 'Шаблонизирует манифесты и управляет релизами. Argo CD умеет рендерить Helm-чарты.', links: ['argocd', 'ci'] },
  { id: 'argocd', label: 'Argo CD', sub: 'GitOps-контроллер', zone: 'delivery', section: 'k8s-delivery', topic: 'gitops', description: 'Сравнивает состояние кластера с Git и применяет разницу через API Server. Показывает drift и умеет self-heal.', links: ['git', 'api-server', 'helm'] },

  // ── External
  { id: 'client', label: 'Client', sub: 'Браузер / мобильное приложение', zone: 'external', section: 'k8s-networking', topic: 'ingress', description: 'Внешний пользователь. Разрешает DNS-имя во внешний IP балансировщика.', links: ['lb'] },
  { id: 'lb', label: 'LoadBalancer', sub: 'Облачный L4 балансировщик', zone: 'external', section: 'k8s-networking', topic: 'service', description: 'Service типа LoadBalancer: облачный контроллер создаёт внешний балансировщик, который ведёт на NodePort или напрямую на Pod.', links: ['client', 'ingress-ctrl'] },
  { id: 'ingress-ctrl', label: 'Ingress Controller', sub: 'HTTP/HTTPS маршрутизация', zone: 'external', section: 'k8s-networking', topic: 'ingress', description: 'ingress-nginx, Traefik, Envoy Gateway. Читает Ingress/HTTPRoute, терминирует TLS и проксирует запросы на endpoints Service.', links: ['lb', 'service', 'secret'] },

  // ── Control plane
  { id: 'api-server', label: 'kube-apiserver', sub: 'Единая точка входа', zone: 'control-plane', section: 'k8s-architecture', topic: 'api-server', description: 'Все — kubectl, контроллеры, kubelet — общаются только с ним. AuthN → AuthZ (RBAC) → Admission → валидация → etcd.', links: ['etcd', 'scheduler', 'controller-manager', 'kubelet', 'rbac', 'argocd'] },
  { id: 'etcd', label: 'etcd', sub: 'Состояние кластера', zone: 'control-plane', section: 'k8s-architecture', topic: 'etcd', description: 'Raft-кластер из 3/5 членов. Доступ только у API Server. Бэкап — etcdctl snapshot save.', links: ['api-server'] },
  { id: 'scheduler', label: 'kube-scheduler', sub: 'Выбор ноды', zone: 'control-plane', section: 'k8s-architecture', topic: 'scheduler', description: 'Watch Pod без nodeName → filter (ресурсы, taints, affinity) → score → binding.', links: ['api-server', 'affinity', 'taints', 'requests'] },
  { id: 'controller-manager', label: 'controller-manager', sub: 'Reconciliation loops', zone: 'control-plane', section: 'k8s-architecture', topic: 'controller-manager', description: 'Deployment, ReplicaSet, Node, Job, EndpointSlice и другие контроллеры приводят status к spec.', links: ['api-server', 'deployment', 'replicaset', 'endpointslice'] },

  // ── Workloads
  { id: 'deployment', label: 'Deployment', sub: 'Stateless-приложения', zone: 'workloads', section: 'k8s-workloads', topic: 'deployment', description: 'Управляет ReplicaSet-ами: rolling update, откат, история ревизий.', links: ['replicaset', 'hpa', 'controller-manager'] },
  { id: 'replicaset', label: 'ReplicaSet', sub: 'Нужное число реплик', zone: 'workloads', section: 'k8s-workloads', topic: 'deployment', description: 'Поддерживает replicas Pod по selector. Напрямую почти не используется — им управляет Deployment.', links: ['deployment', 'pod-a', 'pod-b'] },
  { id: 'statefulset', label: 'StatefulSet', sub: 'БД, брокеры, кворум', zone: 'workloads', section: 'k8s-workloads', topic: 'statefulset', description: 'Стабильные имена (db-0, db-1), порядок, volumeClaimTemplates и headless Service.', links: ['pod-db', 'pvc'] },
  { id: 'daemonset', label: 'DaemonSet', sub: 'Агент на каждой ноде', zone: 'workloads', section: 'k8s-workloads', topic: 'daemonset', description: 'Fluent Bit, node-exporter, CNI-агенты — по одному Pod на ноду.', links: ['pod-agent-1', 'pod-agent-2', 'loki'] },
  { id: 'job', label: 'Job / CronJob', sub: 'Задачи до завершения', zone: 'workloads', section: 'k8s-workloads', topic: 'job-cronjob', description: 'Миграции, бэкапы, отчёты. backoffLimit, activeDeadlineSeconds, concurrencyPolicy.', links: ['controller-manager'] },

  // ── Nodes
  { id: 'kubelet', label: 'kubelet', sub: 'Агент ноды', zone: 'node', node: 1, section: 'k8s-architecture', topic: 'kubelet', description: 'Получает PodSpec, вызывает containerd по CRI, выполняет probes, репортит status, вытесняет Pod при нехватке ресурсов.', links: ['api-server', 'containerd', 'probes', 'pod-a'] },
  { id: 'containerd', label: 'containerd', sub: 'Container runtime (CRI)', zone: 'node', node: 1, section: 'docker', topic: 'linux-containers', description: 'Скачивает образы, создаёт sandbox и контейнеры через runc: namespaces + cgroups.', links: ['kubelet', 'registry'] },
  { id: 'kube-proxy', label: 'kube-proxy', sub: 'iptables / IPVS', zone: 'node', node: 1, section: 'k8s-networking', topic: 'service', description: 'Программирует правила, которые превращают ClusterIP в IP конкретного Pod. В Cilium заменяется eBPF.', links: ['service', 'endpointslice'] },
  { id: 'cni', label: 'CNI', sub: 'Calico · Cilium', zone: 'node', node: 2, section: 'k8s-networking', topic: 'network-policy', description: 'Выдаёт Pod IP, связывает ноды в плоскую сеть и реализует NetworkPolicy.', links: ['netpol', 'pod-a', 'pod-db'] },
  { id: 'pod-a', label: 'Pod api-7c9', sub: 'Deployment · Ready', zone: 'node', node: 1, section: 'k8s-workloads', topic: 'pod', description: 'Реплика Deployment. Получает трафик через Service, пока проходит readinessProbe.', links: ['replicaset', 'service', 'configmap', 'kubelet'] },
  { id: 'pod-agent-1', label: 'Pod fluent-bit', sub: 'DaemonSet', zone: 'node', node: 1, section: 'k8s-workloads', topic: 'daemonset', description: 'Читает /var/log/pods на ноде и отправляет логи в Loki.', links: ['daemonset', 'loki'] },
  { id: 'pod-b', label: 'Pod api-x81', sub: 'Deployment · Ready', zone: 'node', node: 2, section: 'k8s-workloads', topic: 'pod', description: 'Вторая реплика на другой ноде — благодаря topologySpreadConstraints/anti-affinity.', links: ['replicaset', 'service', 'topology'] },
  { id: 'pod-db', label: 'Pod postgres-0', sub: 'StatefulSet · PVC', zone: 'node', node: 2, section: 'k8s-workloads', topic: 'statefulset', description: 'Стабильное имя и собственный PVC data-postgres-0.', links: ['statefulset', 'pvc', 'secret'] },
  { id: 'pod-agent-2', label: 'Pod fluent-bit', sub: 'DaemonSet', zone: 'node', node: 2, section: 'k8s-workloads', topic: 'daemonset', description: 'Тот же DaemonSet — на каждой ноде свой экземпляр.', links: ['daemonset', 'loki'] },

  // ── Networking
  { id: 'service', label: 'Service', sub: 'Стабильный адрес', zone: 'networking', section: 'k8s-networking', topic: 'service', description: 'ClusterIP + DNS-имя для группы Pod по selector. Типы: ClusterIP, NodePort, LoadBalancer, headless.', links: ['endpointslice', 'kube-proxy', 'coredns', 'ingress-ctrl', 'pod-a', 'pod-b'] },
  { id: 'endpointslice', label: 'EndpointSlice', sub: 'Готовые endpoints', zone: 'networking', section: 'k8s-networking', topic: 'service', description: 'Список IP:port Pod с флагом ready. Обновляется контроллером при изменении readiness.', links: ['service', 'probes', 'controller-manager'] },
  { id: 'coredns', label: 'CoreDNS', sub: 'cluster.local', zone: 'networking', section: 'k8s-networking', topic: 'dns', description: 'Отвечает на <svc>.<ns>.svc.cluster.local. Обычно Deployment в kube-system за Service kube-dns.', links: ['service'] },
  { id: 'netpol', label: 'NetworkPolicy', sub: 'Firewall для Pod', zone: 'networking', section: 'k8s-networking', topic: 'network-policy', description: 'Разрешающие правила ingress/egress по labels и namespace. Работает, только если CNI их поддерживает.', links: ['cni'] },

  // ── Storage
  { id: 'storageclass', label: 'StorageClass', sub: 'Тип и provisioner', zone: 'storage', section: 'k8s-storage', topic: 'storage', description: 'Описывает, как создавать диски: CSI-драйвер, параметры, reclaimPolicy, volumeBindingMode.', links: ['pvc', 'csi'] },
  { id: 'pvc', label: 'PVC', sub: 'Запрос тома', zone: 'storage', section: 'k8s-storage', topic: 'storage', description: 'Приложение просит «10Gi RWO класса fast» — и получает привязанный PV.', links: ['pv', 'storageclass', 'pod-db', 'statefulset'] },
  { id: 'pv', label: 'PV', sub: 'Реальный том', zone: 'storage', section: 'k8s-storage', topic: 'storage', description: 'Объект, представляющий диск. Создаётся динамически через CSI или вручную.', links: ['pvc', 'csi'] },
  { id: 'csi', label: 'CSI Driver', sub: 'EBS · Ceph · Longhorn', zone: 'storage', section: 'k8s-storage', topic: 'storage', description: 'Плагин, который создаёт, подключает и монтирует диски на ноде.', links: ['storageclass', 'pv'] },

  // ── Config
  { id: 'configmap', label: 'ConfigMap', sub: 'Настройки', zone: 'config', section: 'k8s-config', topic: 'configmap-secret', description: 'Несекретная конфигурация как env или файлы. Изменение env требует рестарта Pod.', links: ['pod-a'] },
  { id: 'secret', label: 'Secret', sub: 'Пароли, токены, TLS', zone: 'config', section: 'k8s-config', topic: 'configmap-secret', description: 'base64 — не шифрование! Нужны encryption at rest, RBAC и External Secrets / Vault.', links: ['pod-db', 'ingress-ctrl', 'rbac'] },
  { id: 'probes', label: 'Probes', sub: 'startup · readiness · liveness', zone: 'config', section: 'k8s-config', topic: 'probes', description: 'readiness управляет трафиком, liveness — рестартом, startup — защищает медленный старт.', links: ['kubelet', 'endpointslice'] },
  { id: 'requests', label: 'Requests / Limits', sub: 'CPU, память, QoS', zone: 'config', section: 'k8s-config', topic: 'resources', description: 'requests — для планирования, limits — потолок: CPU троттлится, память — OOMKilled.', links: ['scheduler', 'hpa', 'vpa'] },

  // ── Scheduling
  { id: 'affinity', label: 'Affinity', sub: 'node / pod (anti)', zone: 'scheduling', section: 'k8s-scheduling', topic: 'scheduling', description: 'Притяжение/отталкивание к нодам и другим Pod. required — жёстко, preferred — по весу.', links: ['scheduler'] },
  { id: 'taints', label: 'Taints / Tolerations', sub: 'Отталкивание нод', zone: 'scheduling', section: 'k8s-scheduling', topic: 'scheduling', description: 'Taint на ноде не пускает Pod без toleration: выделенные GPU-ноды, control plane.', links: ['scheduler'] },
  { id: 'topology', label: 'Topology Spread', sub: 'Распределение по зонам', zone: 'scheduling', section: 'k8s-scheduling', topic: 'scheduling', description: 'maxSkew по zone/hostname, чтобы падение одной зоны не убило все реплики.', links: ['scheduler', 'pod-b', 'pdb'] },

  // ── Security
  { id: 'rbac', label: 'RBAC', sub: 'Role · Binding', zone: 'security', section: 'k8s-security', topic: 'rbac', description: 'Разрешающие правила verbs × resources × namespace. Проверяются API Server на каждый запрос.', links: ['api-server', 'sa'] },
  { id: 'sa', label: 'ServiceAccount', sub: 'Идентичность Pod', zone: 'security', section: 'k8s-security', topic: 'rbac', description: 'Pod получает короткоживущий projected-токен. Без нужды — automountServiceAccountToken: false.', links: ['rbac', 'pod-a'] },
  { id: 'psa', label: 'Pod Security', sub: 'securityContext · PSA', zone: 'security', section: 'k8s-security', topic: 'pod-security', description: 'runAsNonRoot, readOnlyRootFilesystem, drop ALL capabilities; уровни baseline/restricted на namespace.', links: ['api-server'] },

  // ── Scaling
  { id: 'hpa', label: 'HPA', sub: 'Горизонтально', zone: 'scaling', section: 'k8s-scaling', topic: 'autoscaling', description: 'Меняет replicas по CPU/памяти/кастомным метрикам. Нужны requests и metrics-server.', links: ['deployment', 'requests', 'prometheus'] },
  { id: 'vpa', label: 'VPA', sub: 'Вертикально', zone: 'scaling', section: 'k8s-scaling', topic: 'autoscaling', description: 'Подбирает requests/limits по факту потребления. Конфликтует с HPA по CPU.', links: ['requests'] },
  { id: 'ca', label: 'Cluster Autoscaler', sub: 'Karpenter', zone: 'scaling', section: 'k8s-scaling', topic: 'autoscaling', description: 'Добавляет ноды, если Pod Pending из-за нехватки ресурсов, и удаляет пустые.', links: ['scheduler', 'pdb'] },
  { id: 'pdb', label: 'PDB', sub: 'Disruption budget', zone: 'scaling', section: 'k8s-scaling', topic: 'pdb-ha', description: 'Ограничивает добровольные выселения (drain, autoscaler): minAvailable / maxUnavailable.', links: ['ca', 'topology'] },

  // ── Observability
  { id: 'prometheus', label: 'Prometheus', sub: 'Метрики (pull)', zone: 'observability', section: 'k8s-observability', topic: 'monitoring', description: 'Скрейпит /metrics по ServiceMonitor, хранит time series, считает правила алертов.', links: ['alertmanager', 'grafana', 'hpa'] },
  { id: 'grafana', label: 'Grafana', sub: 'Дашборды', zone: 'observability', section: 'k8s-observability', topic: 'monitoring', description: 'Визуализация метрик (PromQL) и логов (LogQL) в одном месте.', links: ['prometheus', 'loki'] },
  { id: 'alertmanager', label: 'Alertmanager', sub: 'Маршрутизация алертов', zone: 'observability', section: 'k8s-observability', topic: 'monitoring', description: 'Группирует, дедуплицирует, подавляет и отправляет алерты в Slack/Telegram/PagerDuty.', links: ['prometheus'] },
  { id: 'loki', label: 'Loki', sub: 'Логи', zone: 'observability', section: 'k8s-observability', topic: 'logging', description: 'Хранит логи с индексом только по labels. Получает их от Fluent Bit / Promtail / Alloy.', links: ['grafana', 'daemonset', 'pod-agent-1'] },
]

export const MAP_ITEM_BY_ID: ReadonlyMap<string, MapItem> = new Map(MAP_ITEMS.map((i) => [i.id, i]))

/** Найти элемент карты по id элемента или по id темы (ссылка «На карте кластера»). */
export function findMapItem(key: string | null): MapItem | undefined {
  if (!key) return undefined
  return MAP_ITEM_BY_ID.get(key) ?? MAP_ITEMS.find((i) => i.topic === key)
}

/** Связи симметричны: если A ссылается на B, то и B подсвечивает A. */
const LINKS = new Map<string, Set<string>>()
for (const item of MAP_ITEMS) {
  for (const l of item.links) {
    if (!LINKS.has(item.id)) LINKS.set(item.id, new Set())
    if (!LINKS.has(l)) LINKS.set(l, new Set())
    LINKS.get(item.id)!.add(l)
    LINKS.get(l)!.add(item.id)
  }
}

export function linksOf(id: string): ReadonlySet<string> {
  return LINKS.get(id) ?? new Set()
}
