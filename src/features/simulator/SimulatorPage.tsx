import { Link, useRouter } from '../../app/router'
import { FLOWS } from '../../content/flows'
import { FLOWS_META } from '../../content/flowsMeta'
import { LEVEL_LABEL } from '../../content/meta'
import { getSection } from '../../content/sections'
import { PageTransition } from '../../components/layout/PageTransition'
import { NotFound } from '../../components/layout/NotFound'
import { Icon } from '../../components/ui/Icon'
import { Rich } from '../../components/blocks/Rich'
import { Simulator } from './Simulator'
import { useSim } from './SimContext'

export default function SimulatorPage({ id }: { id: string }) {
  const { location } = useRouter()
  const flow = FLOWS[id]
  if (!flow) return <NotFound what="Симуляция" />
  const initialStep = Number(location.query.get('step') ?? '1') - 1 || 0
  const section = getSection(flow.section)
  const idx = FLOWS_META.findIndex((f) => f.id === id)
  const next = FLOWS_META[idx + 1]

  return (
    <PageTransition>
      <div className="page page-wide sim-page">
        <header className="sim-head">
          <nav className="crumbs" aria-label="Хлебные крошки">
            <Link to="/sim" type="nav-back">
              Симулятор
            </Link>
            <Icon name="chevron" size={12} />
            <span>{section.title}</span>
          </nav>
          <div className="topic-title-row">
            <h1 translate="no">{flow.title}</h1>
            <span className={`badge badge-level-${flow.level}`}>{LEVEL_LABEL[flow.level]}</span>
          </div>
          <p className="topic-summary">{flow.summary}</p>
        </header>

        <Simulator.Provider flow={flow} initialStep={initialStep}>
          <Simulator.Controls />
          <div className="sim-layout">
            <div className="sim-main">
              <SimView />
              <Simulator.Steps />
            </div>
            <Simulator.Inspector />
          </div>
          <p className="sim-hint muted">
            <kbd>Space</kbd> play/pause · <kbd>←</kbd>
            <kbd>→</kbd> шаги · <kbd>R</kbd> заново · <kbd>V</kbd> схема/sequence · клик по блоку — открыть тему
          </p>
        </Simulator.Provider>

        <section className="sim-takeaways card">
          <h2>Что вынести из сценария</h2>
          <ul className="b-list">
            {flow.takeaways.map((t, i) => (
              <li key={i}>
                <Rich text={t} />
              </li>
            ))}
          </ul>
          {next ? (
            <Link to={`/sim/${next.id}`} className="btn">
              Следующий сценарий: {next.title} <Icon name="next" size={16} />
            </Link>
          ) : null}
        </section>
      </div>
    </PageTransition>
  )
}

/** Явные варианты вида вместо boolean-пропсов (patterns-explicit-variants). */
function SimView() {
  const { state } = useSim()
  return state.view === 'stage' ? <Simulator.Stage /> : <Simulator.Sequence />
}
