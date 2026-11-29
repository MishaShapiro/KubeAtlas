import type { SectionId, TopicMeta } from './types'

/** Лёгкий индекс тем. Тела тем — в `topics/*`, грузятся лениво. */
export const TOPICS: TopicMeta[] = [
  // ── Архитектура
  {
    id: 'api-server',
    title: 'kube-apiserver',
    section: 'k8s-architecture',
    level: 'middle',
    summary: 'Единственная точка входа в кластер: аутентификация, авторизация, admission, валидация и запись в etcd.',
    tags: ['control plane', 'api', 'admission', 'rbac', 'watch'],
  },
  {
    id: 'etcd',
    title: 'etcd',
    section: 'k8s-architecture',
    level: 'middle',
    summary: 'Распределённое key-value хранилище состояния кластера на Raft. Бэкап etcd = бэкап кластера.',
    tags: ['control plane', 'raft', 'backup', 'snapshot'],
  },
  {
    id: 'scheduler',
    title: 'kube-scheduler',
    section: 'k8s-architecture',
    level: 'middle',
    summary: 'Выбирает ноду для Pod: фильтрация по ограничениям, затем скоринг. Сам ничего не запускает.',
    tags: ['control plane', 'filter', 'score', 'binding'],
  },
  {
    id: 'controller-manager',
    title: 'kube-controller-manager',
    section: 'k8s-architecture',
    level: 'middle',
    summary: 'Набор контроллеров, которые в цикле приводят фактическое состояние к желаемому (reconciliation loop).',
    tags: ['control plane', 'reconcile', 'controllers', 'operators'],
  },
  {
    id: 'kubelet',
    title: 'kubelet и container runtime',
    section: 'k8s-architecture',
    level: 'middle',
    summary: 'Агент на каждой ноде: получает PodSpec, через CRI запускает контейнеры в containerd, выполняет probes.',
    tags: ['node', 'cri', 'containerd', 'probes', 'eviction'],
  },
  // ── Workloads
  {
    id: 'pod',
    title: 'Pod',
    section: 'k8s-workloads',
    level: 'basic',
    summary: 'Минимальная единица развёртывания: один или несколько контейнеров с общей сетью и томами.',
    tags: ['workload', 'containers', 'init', 'sidecar', 'lifecycle'],
  },
  {
    id: 'deployment',
    title: 'Deployment и ReplicaSet',
    section: 'k8s-workloads',
    level: 'basic',
    summary: 'Stateless-приложения: декларативные обновления, rolling update, откат и управление репликами.',
    tags: ['workload', 'rolling update', 'rollback', 'replicaset'],
  },
  {
    id: 'statefulset',
    title: 'StatefulSet',
    section: 'k8s-workloads',
    level: 'middle',
    summary: 'Stateful-приложения: стабильные имена, порядок запуска и собственный PVC на каждую реплику.',
    tags: ['workload', 'databases', 'headless', 'pvc'],
  },
  {
    id: 'daemonset',
    title: 'DaemonSet',
    section: 'k8s-workloads',
    level: 'middle',
    summary: 'По одному Pod на каждой (или выбранной) ноде: агенты логов, мониторинга, CNI.',
    tags: ['workload', 'agents', 'node'],
  },
  {
    id: 'job-cronjob',
    title: 'Job и CronJob',
    section: 'k8s-workloads',
    level: 'basic',
    summary: 'Задачи, которые должны завершиться: миграции, бэкапы, отчёты — разово или по расписанию.',
    tags: ['workload', 'batch', 'schedule', 'backoffLimit'],
  },
  // ── Сеть
  {
    id: 'service',
    title: 'Service и EndpointSlice',
    section: 'k8s-networking',
    level: 'basic',
    summary: 'Стабильный адрес для набора Pod: ClusterIP, NodePort, LoadBalancer, headless. kube-proxy и балансировка.',
    tags: ['network', 'clusterip', 'kube-proxy', 'endpoints'],
  },
  {
    id: 'ingress',
    title: 'Ingress и Gateway API',
    section: 'k8s-networking',
    level: 'middle',
    summary: 'HTTP(S)-маршрутизация снаружи в кластер: хосты, пути, TLS. Ingress Controller и новый Gateway API.',
    tags: ['network', 'http', 'tls', 'nginx', 'gateway'],
  },
  {
    id: 'dns',
    title: 'CoreDNS и DNS в кластере',
    section: 'k8s-networking',
    level: 'middle',
    summary: 'Как Pod находит Service по имени: записи, search-домены, ndots и типичные DNS-проблемы.',
    tags: ['network', 'dns', 'coredns', 'ndots'],
  },
  {
    id: 'network-policy',
    title: 'CNI и NetworkPolicy',
    section: 'k8s-networking',
    level: 'middle',
    summary: 'Сетевая модель Kubernetes, плагины CNI (Calico, Cilium) и firewall между Pod через NetworkPolicy.',
    tags: ['network', 'cni', 'calico', 'cilium', 'firewall'],
  },
  // ── Storage
  {
    id: 'storage',
    title: 'PV, PVC и StorageClass',
    section: 'k8s-storage',
    level: 'middle',
    summary: 'Постоянные данные: запрос тома (PVC), динамическое создание через StorageClass и CSI, access modes.',
    tags: ['storage', 'pv', 'pvc', 'csi', 'reclaim'],
  },
  // ── Config
  {
    id: 'configmap-secret',
    title: 'ConfigMap и Secret',
    section: 'k8s-config',
    level: 'basic',
    summary: 'Отделение конфигурации от образа: env, файлы, обновление конфигов и безопасное хранение секретов.',
    tags: ['config', 'env', 'secrets', 'external-secrets'],
  },
  {
    id: 'probes',
    title: 'Probes: startup, readiness, liveness',
    section: 'k8s-config',
    level: 'middle',
    summary: 'Как Kubernetes понимает, что приложение запустилось, готово к трафику и не зависло.',
    tags: ['health', 'readiness', 'liveness', 'startup'],
  },
  {
    id: 'resources',
    title: 'Requests, Limits и QoS',
    section: 'k8s-config',
    level: 'middle',
    summary: 'Ресурсы контейнера: планирование по requests, CPU throttling, OOMKilled, классы QoS, LimitRange и ResourceQuota.',
    tags: ['cpu', 'memory', 'oom', 'qos', 'quota'],
  },
  // ── Scheduling
  {
    id: 'scheduling',
    title: 'Affinity, Taints и Topology Spread',
    section: 'k8s-scheduling',
    level: 'middle',
    summary: 'Управление размещением: nodeSelector, node/pod affinity, taints и tolerations, распределение по зонам.',
    tags: ['scheduling', 'affinity', 'taints', 'zones'],
  },
  // ── Security
  {
    id: 'rbac',
    title: 'RBAC и ServiceAccount',
    section: 'k8s-security',
    level: 'middle',
    summary: 'Кто и что может делать в API: Role, ClusterRole, Binding, ServiceAccount и принцип наименьших прав.',
    tags: ['security', 'rbac', 'serviceaccount', 'auth'],
  },
  {
    id: 'pod-security',
    title: 'securityContext и Pod Security',
    section: 'k8s-security',
    level: 'middle',
    summary: 'Запуск без root, read-only FS, capabilities, seccomp и Pod Security Admission (baseline/restricted).',
    tags: ['security', 'psa', 'capabilities', 'seccomp'],
  },
  // ── Scaling
  {
    id: 'autoscaling',
    title: 'HPA, VPA и Cluster Autoscaler',
    section: 'k8s-scaling',
    level: 'middle',
    summary: 'Горизонтальное и вертикальное масштабирование Pod и автоматическое добавление нод.',
    tags: ['scaling', 'hpa', 'vpa', 'metrics-server', 'karpenter'],
  },
  {
    id: 'pdb-ha',
    title: 'PodDisruptionBudget и HA',
    section: 'k8s-scaling',
    level: 'middle',
    summary: 'Как пережить drain, обновление нод и падение зоны: PDB, anti-affinity, graceful shutdown.',
    tags: ['ha', 'pdb', 'drain', 'graceful'],
  },
  // ── Observability
  {
    id: 'monitoring',
    title: 'Prometheus, Grafana, Alertmanager',
    section: 'k8s-observability',
    level: 'middle',
    summary: 'Сбор метрик pull-моделью, ServiceMonitor, PromQL, алерты и дашборды. Golden signals.',
    tags: ['prometheus', 'promql', 'alerts', 'grafana'],
  },
  {
    id: 'logging',
    title: 'Логи: Loki, Fluent Bit',
    section: 'k8s-observability',
    level: 'middle',
    summary: 'Куда пишутся логи контейнеров, как их собирают агенты на нодах и ищут в Loki/ELK.',
    tags: ['logs', 'loki', 'fluent-bit', 'elk'],
  },
  // ── Delivery
  {
    id: 'helm',
    title: 'Helm',
    section: 'k8s-delivery',
    level: 'middle',
    summary: 'Пакетный менеджер Kubernetes: чарты, values, шаблоны, релизы и откаты.',
    tags: ['helm', 'charts', 'templates', 'release'],
  },
  {
    id: 'gitops',
    title: 'GitOps и Argo CD',
    section: 'k8s-delivery',
    level: 'middle',
    summary: 'Git как источник правды: Argo CD синхронизирует кластер с репозиторием, drift detection, self-heal.',
    tags: ['gitops', 'argocd', 'flux', 'sync'],
  },
  // ── Troubleshooting
  {
    id: 'troubleshooting',
    title: 'Плейбук диагностики',
    section: 'k8s-troubleshooting',
    level: 'middle',
    summary: 'Пошаговый алгоритм: Pod не стартует, сервис недоступен, нода NotReady, всё медленно.',
    tags: ['debug', 'incidents', 'kubectl', 'events'],
  },
  // ── Docker
  {
    id: 'docker-basics',
    title: 'Образы, слои и контейнеры',
    section: 'docker',
    level: 'basic',
    summary: 'Что такое образ и контейнер, как устроены слои и кэш, registry, теги и digest.',
    tags: ['docker', 'image', 'layers', 'registry', 'oci'],
  },
  {
    id: 'dockerfile',
    title: 'Dockerfile и multi-stage',
    section: 'docker',
    level: 'middle',
    summary: 'Как писать production-Dockerfile: кэширование, multi-stage, минимальные образы, non-root, .dockerignore.',
    tags: ['docker', 'dockerfile', 'multi-stage', 'build'],
  },
  {
    id: 'docker-compose',
    title: 'Сети, тома и Compose',
    section: 'docker',
    level: 'basic',
    summary: 'Сетевые драйверы Docker, volumes и bind mounts, локальное окружение на Docker Compose.',
    tags: ['docker', 'network', 'volumes', 'compose'],
  },
  // ── Linux
  {
    id: 'linux-containers',
    title: 'Namespaces и cgroups',
    section: 'linux',
    level: 'middle',
    summary: 'Механизмы ядра, из которых сделан контейнер: изоляция (namespaces) и ограничение ресурсов (cgroups).',
    tags: ['linux', 'namespaces', 'cgroups', 'kernel'],
  },
  {
    id: 'linux-network',
    title: 'Сетевая диагностика в Linux',
    section: 'linux',
    level: 'middle',
    summary: 'ip, ss, dig, curl, tcpdump, iptables — инструменты, без которых не разобраться в сети Kubernetes.',
    tags: ['linux', 'network', 'tcpdump', 'iptables'],
  },
  // ── CI/CD
  {
    id: 'ci-pipeline',
    title: 'CI/CD пайплайн',
    section: 'cicd',
    level: 'middle',
    summary: 'Этапы пайплайна от коммита до production: сборка, тесты, сканирование, публикация образа, деплой.',
    tags: ['ci', 'cd', 'gitlab', 'github actions', 'pipeline'],
  },
]

export const TOPIC_BY_ID: ReadonlyMap<string, TopicMeta> = new Map(TOPICS.map((t) => [t.id, t]))

const bySection = new Map<SectionId, TopicMeta[]>()
for (const t of TOPICS) {
  const list = bySection.get(t.section)
  if (list) list.push(t)
  else bySection.set(t.section, [t])
}

export function topicsOfSection(id: SectionId): TopicMeta[] {
  return bySection.get(id) ?? []
}

export const LEVEL_LABEL = { basic: 'Base', middle: 'Middle', advanced: 'Advanced' } as const
