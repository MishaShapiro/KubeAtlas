import type { TopicBody } from '../types'
import { architecture } from './k8s/architecture'
import { workloads } from './k8s/workloads'
import { networking } from './k8s/networking'
import { storageConfig } from './k8s/storageConfig'

/** Чанк «ядро Kubernetes»: архитектура, workloads, сеть, хранилище, конфигурация. */
const bundle: Record<string, TopicBody> = { ...architecture, ...workloads, ...networking, ...storageConfig }
export default bundle
