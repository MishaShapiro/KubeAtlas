import type { Flow } from '../types'
import { hpaScale, kubectlApply, rollingUpdate } from './controlPlane'
import { httpRequest, serviceDns } from './network'
import { gitopsDelivery } from './delivery'

/** Сценарии симулятора. Модуль импортируется только страницей симулятора (отдельный чанк). */
export const FLOWS: Record<string, Flow> = Object.fromEntries(
  [kubectlApply, httpRequest, serviceDns, rollingUpdate, hpaScale, gitopsDelivery].map((f) => [f.id, f]),
)
