import { useState } from 'react'
import { replaceQuery, useRouter } from '../../app/router'
import { findMapItem, linksOf, MAP_ITEMS, ZONES } from '../../content/clusterMap'
import { SECTIONS, getSection, parseSectionId } from '../../content/sections'
import type { MapItem, MapZone, SectionId } from '../../content/types'
import { PageTransition } from '../../components/layout/PageTransition'
import { MapLinks } from './MapLinks'
import { MapDetails } from './MapDetails'

const USED_SECTIONS = SECTIONS.filter((s) => MAP_ITEMS.some((i) => i.section === s.id))

const byZone = new Map<string, MapItem[]>()
for (const it of MAP_ITEMS) {
  const key = it.zone === 'node' ? `node-${it.node}` : it.zone
  const list = byZone.get(key)
  if (list) list.push(it)
  else byZone.set(key, [it])
}

const ZONE_META = new Map(ZONES.map((z) => [z.id, z]))

/** Раскладка зон на сетке карты (grid-area в map.css). */
const LAYOUT: { key: string; zone: MapZone; title?: string }[] = [
  { key: 'delivery', zone: 'delivery' },
  { key: 'external', zone: 'external' },
  { key: 'control-plane', zone: 'control-plane' },
  { key: 'workloads', zone: 'workloads' },
  { key: 'node-1', zone: 'node', title: 'worker-1' },
  { key: 'node-2', zone: 'node', title: 'worker-2' },
  { key: 'networking', zone: 'networking' },
  { key: 'storage', zone: 'storage' },
  { key: 'config', zone: 'config' },
  { key: 'scheduling', zone: 'scheduling' },
  { key: 'security', zone: 'security' },
  { key: 'scaling', zone: 'scaling' },
  { key: 'observability', zone: 'observability' },
]

export default function ClusterMapPage() {
  const { location } = useRouter()
  const [selected, setSelected] = useState<string | null>(() => findMapItem(location.query.get('item'))?.id ?? 'api-server')
  const [filter, setFilter] = useState<SectionId | null>(() => parseSectionId(location.query.get('f')))

  const linked = selected ? linksOf(selected) : new Set<string>()
  const selectedItem = selected ? findMapItem(selected) : undefined

  const select = (id: string | null) => {
    setSelected(id)
    replaceQuery({ item: id })
  }
  const pickFilter = (s: SectionId | null) => {
    setFilter(s)
    replaceQuery({ f: s })
  }

  return (
    <PageTransition>
      <div className="page page-wide map-page">
        <header className="page-head">
          <span className="eyebrow">Interactive map</span>
          <h1>Карта кластера Kubernetes</h1>
          <p>
            Логическая схема всего, что окружает приложение: от git push до Pod и его мониторинга. Выберите блок — увидите
            его роль и связи, а затем перейдите к подробному разбору.
          </p>
        </header>

        <div className="filters" role="toolbar" aria-label="Фильтр по разделу">
          <button className="chip" aria-pressed={filter === null} onClick={() => pickFilter(null)}>
            Всё
          </button>
          {USED_SECTIONS.map((s) => (
            <button
              key={s.id}
              className="chip"
              aria-pressed={filter === s.id}
              style={{ ['--c' as string]: `var(${s.color})` }}
              onClick={() => pickFilter(filter === s.id ? null : s.id)}
            >
              <span className="dot" aria-hidden="true" />
              {s.short}
            </button>
          ))}
        </div>

        <div className="map-layout">
          <div
            className={`map${selected ? ' has-selection' : ''}${filter ? ' has-filter' : ''}`}
            onKeyDown={(e) => {
              if (e.key === 'Escape') select(null)
            }}
          >
            {LAYOUT.map((z) => {
              const meta = ZONE_META.get(z.zone)!
              const items = byZone.get(z.key) ?? []
              return (
                <section key={z.key} className={`map-zone zone-${z.key}`} aria-label={z.title ?? meta.title}>
                  <header className="map-zone-head">
                    <strong>{z.title ?? meta.title}</strong>
                    <span>{z.zone === 'node' ? 'kubelet · runtime · Pods' : meta.sub}</span>
                  </header>
                  <div className="map-items">
                    {items.map((it) => {
                      const sec = getSection(it.section)
                      const isSel = it.id === selected
                      const isLinked = linked.has(it.id)
                      const dim = filter !== null && it.section !== filter
                      return (
                        <button
                          key={it.id}
                          type="button"
                          data-map-id={it.id}
                          className={`map-item${isSel ? ' is-selected' : ''}${isLinked ? ' is-linked' : ''}${dim ? ' is-dim' : ''}${it.id.startsWith('pod-') ? ' is-pod' : ''}`}
                          style={{ ['--c' as string]: `var(${sec.color})` }}
                          aria-pressed={isSel}
                          onClick={() => select(isSel ? null : it.id)}
                        >
                          <span className="map-item-label" translate="no">
                            {it.label}
                          </span>
                          <span className="map-item-sub">{it.sub}</span>
                        </button>
                      )
                    })}
                  </div>
                </section>
              )
            })}
            <MapLinks from={selected} to={linked} />
          </div>

          <MapDetails item={selectedItem} onSelect={select} />
        </div>
        <p className="map-note muted">
          Карта показывает логические группы, а не физическое размещение. Например, CoreDNS и Ingress Controller — обычные
          Pod на worker-нодах, а kube-proxy может быть заменён eBPF-реализацией CNI (Cilium).
        </p>
      </div>
    </PageTransition>
  )
}
