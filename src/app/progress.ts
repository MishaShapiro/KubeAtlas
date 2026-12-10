import { useSyncExternalStore } from 'react'
import { readJSON, writeJSON } from './storage'

/**
 * Прогресс обучения. Схема версионирована (client-localstorage-schema):
 * при изменении формата — новый ключ и миграция.
 */
type ProgressV1 = {
  v: 1
  learned: string[]
  checks: Record<string, number[]>
  roadmap: string[]
}

/** Самооценка по вопросу тренажёра: «знаю» или «повторить». */
export type InterviewMark = 'known' | 'review'

type ProgressV2 = {
  v: 2
  learned: string[]
  /** topicId → индексы отмеченных вопросов самопроверки */
  checks: Record<string, number[]>
  /** id пунктов roadmap: `${stageId}:${index}` */
  roadmap: string[]
  /** id вопроса тренажёра → самооценка */
  interview: Record<string, InterviewMark>
}

const KEY = 'ka:progress:v2'
const KEY_V1 = 'ka:progress:v1'
const EMPTY: ProgressV2 = { v: 2, learned: [], checks: {}, roadmap: [], interview: {} }

/** v1 → v2: чек-листы тем переписаны в вопросы, старые индексы отметок не совпадают — сбрасываем только их. */
function load(): ProgressV2 {
  const cur = readJSON<ProgressV2 | null>(KEY, null)
  if (cur && cur.v === 2) return { ...EMPTY, ...cur }
  const old = readJSON<ProgressV1 | null>(KEY_V1, null)
  if (old && old.v === 1) return { ...EMPTY, learned: old.learned ?? [], roadmap: old.roadmap ?? [] }
  return EMPTY
}

let state: ProgressV2 = load()

const listeners = new Set<() => void>()

function commit(next: ProgressV2) {
  state = next
  writeJSON(KEY, next)
  listeners.forEach((l) => l())
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

export function useProgress(): ProgressV2 {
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
  /** Поставить оценку; повторный клик по той же оценке снимает её. */
  markQuestion(id: string, mark: InterviewMark) {
    const interview = { ...state.interview }
    if (interview[id] === mark) delete interview[id]
    else interview[id] = mark
    commit({ ...state, interview })
  },
  resetInterview(ids: readonly string[]) {
    const interview = { ...state.interview }
    for (const id of ids) delete interview[id]
    commit({ ...state, interview })
  },
}
