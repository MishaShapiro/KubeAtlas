import { useSyncExternalStore } from 'react'
import { readJSON, writeJSON } from './storage'

/**
 * Прогресс обучения. Схема версионирована (client-localstorage-schema):
 * при изменении формата — новый ключ и миграция.
 */
type ProgressV1 = {
  v: 1
  learned: string[]
  /** topicId → индексы отмеченных пунктов чек-листа */
  checks: Record<string, number[]>
  /** id пунктов roadmap: `${stageId}:${index}` */
  roadmap: string[]
}

const KEY = 'ka:progress:v1'
const EMPTY: ProgressV1 = { v: 1, learned: [], checks: {}, roadmap: [] }

let state: ProgressV1 = (() => {
  const s = readJSON<ProgressV1>(KEY, EMPTY)
  return s && s.v === 1 ? { ...EMPTY, ...s } : EMPTY
})()

const listeners = new Set<() => void>()

function commit(next: ProgressV1) {
  state = next
  writeJSON(KEY, next)
  listeners.forEach((l) => l())
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

export function useProgress(): ProgressV1 {
  return useSyncExternalStore(subscribe, () => state)
}

function toggleIn(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
}

export const progressActions = {
  toggleLearned(topicId: string) {
    commit({ ...state, learned: toggleIn(state.learned, topicId) })
  },
  toggleCheck(topicId: string, index: number) {
    const cur = state.checks[topicId] ?? []
    const next = cur.includes(index) ? cur.filter((i) => i !== index) : [...cur, index]
    commit({ ...state, checks: { ...state.checks, [topicId]: next } })
  },
  resetChecks(topicId: string) {
    const checks = { ...state.checks }
    delete checks[topicId]
    commit({ ...state, checks })
  },
  toggleRoadmap(itemId: string) {
    commit({ ...state, roadmap: toggleIn(state.roadmap, itemId) })
  },
}
