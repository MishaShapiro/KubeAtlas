import { SECTION_BY_ID } from './sections'
import { TOPIC_BY_ID } from './meta'
import type { TopicBody, TopicBundleId } from './types'

type Bundle = Record<string, TopicBody>

/** Каждый бандл — отдельный чанк (bundle-dynamic-imports). */
const loaders: Record<TopicBundleId, () => Promise<{ default: Bundle }>> = {
  'k8s-core': () => import('./topics/k8sCore'),
  'k8s-platform': () => import('./topics/k8sPlatform'),
  containers: () => import('./topics/containers'),
  foundation: () => import('./topics/foundation'),
  infra: () => import('./topics/infra'),
  process: () => import('./topics/process'),
  observability: () => import('./topics/observability'),
}

export const BUNDLE_IDS = Object.keys(loaders) as TopicBundleId[]

const cache = new Map<TopicBundleId, Promise<Bundle>>()

function bundleOf(topicId: string): TopicBundleId | null {
  const meta = TOPIC_BY_ID.get(topicId)
  if (!meta) return null
  return SECTION_BY_ID.get(meta.section)?.bundle ?? null
}

export function loadBundle(id: TopicBundleId): Promise<Bundle> {
  let p = cache.get(id)
  if (!p) {
    p = loaders[id]().then((m) => m.default)
    cache.set(id, p)
  }
  return p
}

/** Промис тела темы — стабилен между рендерами (нужно для `use()`). */
const topicCache = new Map<string, Promise<TopicBody | null>>()

export function loadTopic(topicId: string): Promise<TopicBody | null> {
  let p = topicCache.get(topicId)
  if (!p) {
    const bundle = bundleOf(topicId)
    p = bundle ? loadBundle(bundle).then((b) => b[topicId] ?? null) : Promise.resolve(null)
    topicCache.set(topicId, p)
  }
  return p
}

/** Предзагрузка при наведении на ссылку (bundle-preload). */
export function preloadTopic(topicId: string) {
  void loadTopic(topicId)
}
