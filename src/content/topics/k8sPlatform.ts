import type { TopicBody } from '../types'
import { platform } from './k8s/platform'

/** Чанк «платформа»: scheduling, security, scaling, observability, delivery, troubleshooting. */
const bundle: Record<string, TopicBody> = platform
export default bundle
