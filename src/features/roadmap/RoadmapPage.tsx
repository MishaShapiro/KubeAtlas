import { Link } from '../../app/router'
import { progressActions, useProgress } from '../../app/progress'
import { ROADMAP } from '../../content/roadmap'
import { preloadTopic } from '../../content/loadTopics'
import type { RoadmapItem } from '../../content/types'
import { PageTransition } from '../../components/layout/PageTransition'
import { Icon } from '../../components/ui/Icon'

const TOTAL = ROADMAP.reduce((n, s) => n + s.items.length, 0)

export default function RoadmapPage() {
  const progress = useProgress()
  const done = new Set(progress.roadmap)
  const totalDone = ROADMAP.reduce((n, s) => n + s.items.filter((_, i) => done.has(`${s.id}:${i}`)).length, 0)

  return (
    <PageTransition>
      <div className="page rm-page">
        <header className="page-head">
          <span className="eyebrow">Roadmap</span>
          <h1>Маршрут до Middle DevOps</h1>
          <p>
            Этапы идут от фундамента к production. Отмечайте пункты по мере изучения — прогресс сохраняется в браузере.
            Ссылки ведут к разбору темы или к симуляции.
          </p>
          <div className="rm-total">
            <span className="num">
              Пройдено {totalDone} из {TOTAL}
            </span>
            <div className="progress" aria-hidden="true">
              <span style={{ transform: `scaleX(${totalDone / TOTAL})` }} />
            </div>
          </div>
        </header>

        <ol className="rm">
          {ROADMAP.map((stage, si) => {
            const stageDone = stage.items.filter((_, i) => done.has(`${stage.id}:${i}`)).length
            const complete = stageDone === stage.items.length
            return (
              <li key={stage.id} className={`rm-stage${complete ? ' is-complete' : ''}`}>
                <div className="rm-marker" aria-hidden="true">
                  {complete ? <Icon name="check" size={16} /> : <span className="num">{si + 1}</span>}
                </div>
                <div className="rm-card card">
                  <header className="rm-head">
                    <div>
                      <h2>{stage.title}</h2>
                      <p className="muted">{stage.goal}</p>
                    </div>
                    <div className="rm-meta">
                      <span className="badge">{stage.duration}</span>
                      <span className="num muted">
                        {stageDone}/{stage.items.length}
                      </span>
                    </div>
                  </header>
                  <ul className="rm-items">
                    {stage.items.map((item, i) => {
                      const key = `${stage.id}:${i}`
                      return <RoadmapRow key={key} item={item} checked={done.has(key)} onToggle={() => progressActions.toggleRoadmap(key)} />
                    })}
                  </ul>
                  <div className="rm-practice">
                    <span className="eyebrow">
                      <Icon name="flask" size={14} /> Практика
                    </span>
                    <ul>
                      {stage.practice.map((p, i) => (
                        <li key={i}>{p}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      </div>
    </PageTransition>
  )
}

function RoadmapRow({ item, checked, onToggle }: { item: RoadmapItem; checked: boolean; onToggle: () => void }) {
  const to = item.topic ? `/topic/${item.topic}` : item.flow ? `/sim/${item.flow}` : null
  return (
    <li className={`rm-item${checked ? ' is-checked' : ''}`}>
      <label className="rm-check">
        <input type="checkbox" checked={checked} onChange={onToggle} aria-label={`Отметить: ${item.title}`} />
        <span className="check-box" aria-hidden="true">
          {checked ? <Icon name="check" size={12} /> : null}
        </span>
      </label>
      {to ? (
        <Link to={to} className="rm-link" onMouseEnter={item.topic ? () => preloadTopic(item.topic!) : undefined}>
          {item.flow ? <Icon name="sim" size={15} /> : <Icon name="book" size={15} />}
          <span>{item.title}</span>
        </Link>
      ) : (
        <span className="rm-plain">{item.title}</span>
      )}
      {item.note ? <span className="badge rm-note">{item.note}</span> : null}
    </li>
  )
}
