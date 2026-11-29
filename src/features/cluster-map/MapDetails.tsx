import { Link } from '../../app/router'
import { linksOf, MAP_ITEM_BY_ID } from '../../content/clusterMap'
import { TOPIC_BY_ID } from '../../content/meta'
import { getSection } from '../../content/sections'
import { preloadTopic } from '../../content/loadTopics'
import type { MapItem } from '../../content/types'
import { Icon } from '../../components/ui/Icon'

export function MapDetails({ item, onSelect }: { item: MapItem | undefined; onSelect: (id: string | null) => void }) {
  if (!item) {
    return (
      <aside className="map-details card is-empty" aria-live="polite">
        <Icon name="target" size={28} />
        <p>Выберите любой блок на карте, чтобы увидеть его роль, связи и перейти к подробному разбору.</p>
      </aside>
    )
  }
  const section = getSection(item.section)
  const topic = item.topic ? TOPIC_BY_ID.get(item.topic) : undefined
  const links = [...linksOf(item.id)].map((id) => MAP_ITEM_BY_ID.get(id)).filter((x): x is MapItem => !!x)

  return (
    <aside className="map-details card" aria-live="polite" style={{ ['--c' as string]: `var(${section.color})` }}>
      <div className="map-details-head">
        <span className="badge badge-dot">{section.title}</span>
        <button className="btn btn-ghost btn-icon btn-sm" onClick={() => onSelect(null)} aria-label="Снять выбор">
          <Icon name="close" size={16} />
        </button>
      </div>
      <h2 translate="no">{item.label}</h2>
      <p className="map-details-sub">{item.sub}</p>
      {topic && topic.title !== item.label ? (
        <p className="map-details-topic muted">
          Тема: <span translate="no">{topic.title}</span>
        </p>
      ) : null}
      <p>{item.description}</p>

      {links.length ? (
        <div className="map-details-links">
          <span className="eyebrow">Связано с</span>
          <div className="map-details-chips">
            {links.map((l) => (
              <button key={l.id} className="chip" onClick={() => onSelect(l.id)} translate="no">
                {l.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {topic ? (
        <Link
          to={`/topic/${topic.id}`}
          className="btn btn-primary map-details-go"
          onMouseEnter={() => preloadTopic(topic.id)}
        >
          Открыть разбор темы
          <Icon name="next" size={16} />
        </Link>
      ) : null}
    </aside>
  )
}
