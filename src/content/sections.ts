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
    group: 'kubernetes',
    title: 'Мониторинг и логи',
    short: 'Observability',
    description: 'Prometheus, Grafana, Alertmanager, Loki — метрики, алерты и логи.',
    color: '--sec-obs',
    bundle: 'k8s-platform',
  },
  {
    id: 'k8s-delivery',
    group: 'kubernetes',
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
    id: 'docker',
    group: 'containers',
    title: 'Docker и контейнеры',
    short: 'Docker',
    description: 'Образы, слои, Dockerfile, multi-stage сборки, сети и Compose.',
    color: '--sec-docker',
    bundle: 'containers',
  },
  {
    id: 'linux',
    group: 'foundation',
    title: 'Linux для DevOps',
    short: 'Linux',
    description: 'Namespaces и cgroups — то, на чём построены контейнеры, и сетевая диагностика.',
    color: '--sec-linux',
    bundle: 'foundation',
  },
  {
    id: 'cicd',
    group: 'delivery',
    title: 'CI/CD',
    short: 'CI/CD',
    description: 'Пайплайны сборки, тестов и доставки: от коммита до production.',
    color: '--sec-cicd',
    bundle: 'foundation',
  },
]

export const SECTION_BY_ID: ReadonlyMap<SectionId, Section> = new Map(SECTIONS.map((s) => [s.id, s]))

export const GROUP_TITLES: Record<SectionGroup, string> = {
  kubernetes: 'Kubernetes',
  containers: 'Контейнеры',
  foundation: 'Фундамент',
  delivery: 'Доставка',
}

/** Безопасно превратить строку из URL в SectionId. */
export function parseSectionId(v: string | null): SectionId | null {
  return v && SECTION_BY_ID.has(v as SectionId) ? (v as SectionId) : null
}

export function getSection(id: SectionId): Section {
  const s = SECTION_BY_ID.get(id)
  if (!s) throw new Error(`Unknown section ${id}`)
  return s
}
