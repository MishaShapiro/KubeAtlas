import type { Section, SectionGroup, SectionId } from './types'

export const SECTIONS: Section[] = [
  {
    id: 'k8s-architecture',
    group: 'kubernetes',
    title: 'Архитектура кластера',
    short: 'Architecture',
    description: 'Control Plane и Worker Nodes: кто хранит состояние, кто принимает решения и кто запускает контейнеры.',
    color: '--sec-arch',
    bundle: 'k8s-core',
  },
  {
    id: 'k8s-workloads',
    group: 'kubernetes',
    title: 'Workloads',
    short: 'Workloads',
    description: 'Объекты, управляющие жизненным циклом приложений: Pod, Deployment, StatefulSet, DaemonSet, Job.',
    color: '--sec-workloads',
    bundle: 'k8s-core',
  },
  {
    id: 'k8s-networking',
    group: 'kubernetes',
    title: 'Сеть',
    short: 'Networking',
    description: 'Service, Ingress, DNS, CNI и NetworkPolicy — как трафик находит Pod и как его ограничить.',
    color: '--sec-net',
    bundle: 'k8s-core',
  },
  {
    id: 'k8s-storage',
    group: 'kubernetes',
    title: 'Хранилище',
    short: 'Storage',
    description: 'Volumes, PV, PVC, StorageClass и CSI — данные, которые переживают Pod.',
    color: '--sec-storage',
    bundle: 'k8s-core',
  },
  {
    id: 'k8s-config',
    group: 'kubernetes',
    title: 'Конфигурация и ресурсы',
    short: 'Config',
    description: 'ConfigMap, Secret, probes, requests/limits и QoS — как приложение получает настройки и ресурсы.',
    color: '--sec-config',
    bundle: 'k8s-core',
  },
  {
    id: 'k8s-scheduling',
    group: 'kubernetes',
    title: 'Планирование',
    short: 'Scheduling',
    description: 'Affinity, taints/tolerations, topology spread — как Scheduler выбирает ноду.',
    color: '--sec-sched',
    bundle: 'k8s-platform',
  },
  {
    id: 'k8s-security',
    group: 'kubernetes',
    title: 'Безопасность',
    short: 'Security',
    description: 'RBAC, ServiceAccount, securityContext и Pod Security Admission.',
    color: '--sec-security',
    bundle: 'k8s-platform',
  },
  {
    id: 'k8s-scaling',
    group: 'kubernetes',
    title: 'Масштабирование и HA',
    short: 'Scaling',
    description: 'HPA, VPA, Cluster Autoscaler, PodDisruptionBudget — нагрузка и отказоустойчивость.',
    color: '--sec-scaling',
    bundle: 'k8s-platform',
  },
  {
    id: 'k8s-observability',
    group: 'monitoring',
    title: 'Prometheus, Grafana, логи',
    short: 'Monitoring',
    description: 'Prometheus, Grafana, Alertmanager, Loki — метрики, алерты и логи.',
    color: '--sec-obs',
    bundle: 'k8s-platform',
  },
  {
    id: 'k8s-delivery',
    group: 'process',
    title: 'Helm и GitOps',
    short: 'Delivery',
    description: 'Helm-чарты, Argo CD и GitOps-подход к доставке в кластер.',
    color: '--sec-delivery',
    bundle: 'k8s-platform',
  },
  {
    id: 'k8s-troubleshooting',
    group: 'kubernetes',
    title: 'Troubleshooting',
    short: 'Troubleshooting',
    description: 'Системный подход к инцидентам: от симптома к причине.',
    color: '--sec-trouble',
    bundle: 'k8s-platform',
  },
  {
    id: 'linux',
    group: 'infra',
    title: 'Linux для DevOps',
    short: 'Linux',
    description: 'Процессы, права, диски, systemd, namespaces и cgroups — база, на которой стоит всё остальное.',
    color: '--sec-linux',
    bundle: 'foundation',
  },
  {
    id: 'networks',
    group: 'infra',
    title: 'Сети',
    short: 'Networks',
    description: 'OSI и TCP/IP, IP-адреса и маски, NAT, DNS, HTTP и TLS — на уровне понимания, без сетевой инженерии.',
    color: '--sec-networks',
    bundle: 'infra',
  },
  {
    id: 'cloud',
    group: 'infra',
    title: 'Облака',
    short: 'Cloud',
    description: 'IaaS/PaaS/SaaS, регионы и зоны, VPC, IAM, managed Kubernetes и деньги.',
    color: '--sec-cloud',
    bundle: 'infra',
  },
  {
    id: 'docker',
    group: 'infra',
    title: 'Docker и контейнеры',
    short: 'Docker',
    description: 'Образы, слои, Dockerfile, multi-stage сборки, сети и Compose.',
    color: '--sec-docker',
    bundle: 'containers',
  },
  {
    id: 'iac',
    group: 'infra',
    title: 'Infrastructure as Code',
    short: 'IaC',
    description: 'Terraform создаёт инфраструктуру, Ansible настраивает серверы. Всё — кодом в Git.',
    color: '--sec-iac',
    bundle: 'infra',
  },
  {
    id: 'git',
    group: 'process',
    title: 'Git',
    short: 'Git',
    description: 'Ветки, merge и rebase, конфликты, стратегии ветвления и code review.',
    color: '--sec-git',
    bundle: 'process',
  },
  {
    id: 'cicd',
    group: 'process',
    title: 'CI/CD',
    short: 'CI/CD',
    description: 'Пайплайны сборки, тестов и доставки: от коммита до production. Self-hosted GitLab и раннеры.',
    color: '--sec-cicd',
    bundle: 'foundation',
  },
  {
    id: 'devsecops',
    group: 'process',
    title: 'Security в DevOps',
    short: 'DevSecOps',
    description: 'Сканирование образов и зависимостей (Trivy), секреты, supply chain — безопасность внутри пайплайна.',
    color: '--sec-devsecops',
    bundle: 'process',
  },
  {
    id: 'observability',
    group: 'monitoring',
    title: 'Observability',
    short: 'Observability',
    description: 'Метрики, логи, трейсы; VictoriaMetrics, Jaeger, SLO и управление инцидентами.',
    color: '--sec-o11y',
    bundle: 'observability',
  },
]

export const SECTION_BY_ID: ReadonlyMap<SectionId, Section> = new Map(SECTIONS.map((s) => [s.id, s]))

export const GROUP_TITLES: Record<SectionGroup, string> = {
  kubernetes: 'Kubernetes',
  infra: 'Инфраструктура',
  process: 'Процессы',
  monitoring: 'Мониторинг',
}

/** Порядок групп в навигации и на главной. */
export const GROUP_ORDER: SectionGroup[] = ['kubernetes', 'infra', 'process', 'monitoring']

/** Безопасно превратить строку из URL в SectionId. */
export function parseSectionId(v: string | null): SectionId | null {
  return v && SECTION_BY_ID.has(v as SectionId) ? (v as SectionId) : null
}

export function getSection(id: SectionId): Section {
  const s = SECTION_BY_ID.get(id)
  if (!s) throw new Error(`Unknown section ${id}`)
  return s
}
