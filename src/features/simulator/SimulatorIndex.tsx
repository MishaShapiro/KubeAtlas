import { Link } from '../../app/router'
import { FLOWS_META } from '../../content/flowsMeta'
import { LEVEL_LABEL } from '../../content/meta'
import { getSection } from '../../content/sections'
import { PageTransition } from '../../components/layout/PageTransition'
import { Icon } from '../../components/ui/Icon'

export default function SimulatorIndex() {
  return (
    <PageTransition>
      <div className="page page-wide">
        <header className="page-head">
          <span className="eyebrow">Симулятор</span>
          <h1>Как запросы проходят через кластер</h1>
          <p>
            Каждый сценарий — пошаговая анимация: кто кому отправляет запрос, что лежит внутри, какие поля важны и где
            это может сломаться. Управляйте как плеером: Play, шаги вперёд/назад, скорость, вид sequence-диаграммы.
          </p>
        </header>
        <div className="catalog-grid">
          {FLOWS_META.map((f, i) => {
            const sec = getSection(f.section)
            return (
              <Link key={f.id} to={`/sim/${f.id}`} className="topic-card card flow-index-card" style={{ ['--c' as string]: `var(${sec.color})` }}>
                <span className="topic-card-top">
                  <span className="badge badge-dot">{sec.short}</span>
                  <span className={`badge badge-level-${f.level}`}>{LEVEL_LABEL[f.level]}</span>
                  <span className="flow-index-num num">{String(i + 1).padStart(2, '0')}</span>
                </span>
                <strong translate="no">{f.title}</strong>
                <span className="muted">{f.summary}</span>
                <span className="entry-go">
                  <Icon name="play" size={12} /> Запустить
                </span>
              </Link>
            )
          })}
        </div>
      </div>
    </PageTransition>
  )
}
