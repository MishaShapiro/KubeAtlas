import type { Level, SectionId } from './types'

/** Лёгкий индекс сценариев симулятора (сами сценарии — в flows/*, грузятся со страницей симулятора). */
export type FlowMeta = { id: string; title: string; summary: string; section: SectionId; level: Level }

export const FLOWS_META: FlowMeta[] = [
  {
    id: 'kubectl-apply',
    title: 'kubectl apply → Pod Running',
    summary: 'Путь Deployment от команды до запущенного контейнера: API Server, etcd, контроллеры, Scheduler, kubelet.',
    section: 'k8s-architecture',
    level: 'middle',
  },
  {
    id: 'http-request',
    title: 'HTTP-запрос до Pod',
    summary: 'Клиент → DNS → LoadBalancer → Ingress Controller → Service → kube-proxy → Pod и обратно.',
    section: 'k8s-networking',
    level: 'middle',
  },
  {
    id: 'service-dns',
    title: 'Pod → Service по имени',
    summary: 'Как Pod находит другой сервис: resolv.conf, CoreDNS, ClusterIP, iptables DNAT, EndpointSlice.',
    section: 'k8s-networking',
    level: 'middle',
  },
  {
    id: 'rolling-update',
    title: 'Rolling update Deployment',
    summary: 'Новый ReplicaSet, maxSurge/maxUnavailable, readiness-проверки и вывод старых Pod из балансировки.',
    section: 'k8s-workloads',
    level: 'middle',
  },
  {
    id: 'hpa-scale',
    title: 'HPA масштабирует под нагрузкой',
    summary: 'metrics-server → HPA controller → scale subresource → новые Pod → Cluster Autoscaler добавляет ноду.',
    section: 'k8s-scaling',
    level: 'middle',
  },
  {
    id: 'gitops-delivery',
    title: 'git push → production (GitOps)',
    summary: 'CI собирает и сканирует образ, пушит в registry, обновляет манифест; Argo CD синхронизирует кластер.',
    section: 'k8s-delivery',
    level: 'middle',
  },
]

export const FLOW_META_BY_ID: ReadonlyMap<string, FlowMeta> = new Map(FLOWS_META.map((f) => [f.id, f]))
