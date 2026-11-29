import { TOPIC_BY_ID, TOPICS } from './meta'
import { MAP_ITEMS, MAP_ITEM_BY_ID } from './clusterMap'
import { ROADMAP } from './roadmap'
import { FLOWS_META } from './flowsMeta'
import { FLOWS } from './flows'
import { loadBundle } from './loadTopics'
import type { TopicBundleId } from './types'

/**
 * Проверка ссылочной целостности контента. Запускается в dev-режиме (main.tsx)
 * и выводит проблемы в консоль: битые id тем, связей, акторов.
 */
export async function validateContent(): Promise<string[]> {
  const errors: string[] = []
  const bundles: TopicBundleId[] = ['k8s-core', 'k8s-platform', 'containers', 'foundation']
  const bodies = Object.assign({}, ...(await Promise.all(bundles.map(loadBundle))))

  for (const t of TOPICS) {
    const body = bodies[t.id]
    if (!body) {
      errors.push(`topic "${t.id}": нет тела в topics/*`)
      continue
    }
    for (const r of body.related) if (!TOPIC_BY_ID.has(r)) errors.push(`topic "${t.id}": related "${r}" не существует`)
    if (body.flow && !FLOWS[body.flow]) errors.push(`topic "${t.id}": flow "${body.flow}" не существует`)
  }
  for (const id of Object.keys(bodies)) if (!TOPIC_BY_ID.has(id)) errors.push(`тело "${id}" без записи в meta.ts`)

  for (const m of MAP_ITEMS) {
    if (m.topic && !TOPIC_BY_ID.has(m.topic)) errors.push(`map "${m.id}": topic "${m.topic}" не существует`)
    for (const l of m.links) if (!MAP_ITEM_BY_ID.has(l)) errors.push(`map "${m.id}": link "${l}" не существует`)
  }

  for (const s of ROADMAP)
    for (const i of s.items) {
      if (i.topic && !TOPIC_BY_ID.has(i.topic)) errors.push(`roadmap "${s.id}": topic "${i.topic}" не существует`)
      if (i.flow && !FLOWS[i.flow]) errors.push(`roadmap "${s.id}": flow "${i.flow}" не существует`)
    }

  for (const fm of FLOWS_META) if (!FLOWS[fm.id]) errors.push(`flowsMeta "${fm.id}": нет сценария`)
  for (const f of Object.values(FLOWS)) {
    const actors = new Set(f.actors.map((a) => a.id))
    f.steps.forEach((s, i) => {
      if (!actors.has(s.from)) errors.push(`flow "${f.id}" шаг ${i + 1}: from "${s.from}"`)
      if (!actors.has(s.to)) errors.push(`flow "${f.id}" шаг ${i + 1}: to "${s.to}"`)
    })
    for (const a of f.actors) if (a.topic && !TOPIC_BY_ID.has(a.topic)) errors.push(`flow "${f.id}": actor topic "${a.topic}"`)
  }
  return errors
}
