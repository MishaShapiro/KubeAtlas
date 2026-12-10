import { Link } from '../../app/router'
import { useProgress } from '../../app/progress'
import { GROUP_ORDER, GROUP_TITLES, SECTIONS } from '../../content/sections'
import { TOPICS, topicsOfSection } from '../../content/meta'
import { FLOWS_META } from '../../content/flowsMeta'
import { preloadTopic } from '../../content/loadTopics'
import { PageTransition } from '../../components/layout/PageTransition'
import { Icon, type IconName } from '../../components/ui/Icon'

const ENTRY: { to: string; icon: IconName; title: string; text: string }[] = [
  { to: '/map', icon: 'map', title: 'Карта кластера', text: 'Все компоненты Kubernetes на одной схеме. Клик — роль, связи и переход к разбору.' },
  { to: '/sim', icon: 'sim', title: 'Симулятор запросов', text: 'Пошагово: что происходит после kubectl apply, как HTTP-запрос доходит до Pod.' },
  { to: '/roadmap', icon: 'route', title: 'Roadmap', text: 'Маршрут от Linux и Docker до production-Kubernetes с отметками прогресса.' },
  { to: '/topics', icon: 'book', title: 'Справочник', text: 'Теория, YAML с разбором, команды, типичные ошибки и лабораторные по каждой теме.' },
  { to: '/interview', icon: 'quiz', title: 'Тренажёр собеседований', text: 'Реальные вопросы Junior / Middle / Senior со скрытыми ответами: вспомните сами, затем сверьтесь.' },
]

export default function HomePage() {
  const progress = useProgress()
  const learned = progress.learned.length
  const pct = learned / TOPICS.length

  return (
    <PageTransition>
      <div className="page page-wide home">
        <section className="hero">
          <div className="hero-text">
            <span className="eyebrow">Kubernetes · Linux · Docker · Terraform · CI/CD · Observability</span>
            <h1>
              Разберитесь, как Kubernetes <span className="grad">работает внутри</span>
            </h1>
            <p>
              Интерактивный атлас для уровня Middle DevOps: кликайте по компонентам кластера, запускайте пошаговые
              симуляции, читайте YAML с построчным разбором и готовьтесь к собеседованию в тренажёре вопросов.
            </p>
            <div className="hero-actions">
              <Link to="/map" className="btn btn-primary">
                <Icon name="map" size={16} />
                Открыть карту кластера
              </Link>
              <Link to="/sim/kubectl-apply" className="btn">
                <Icon name="play" size={14} />
                Симуляция kubectl apply
              </Link>
            </div>
            <div className="hero-progress">
              <div className="hero-progress-row">
                <span>Изучено тем</span>
                <span className="num">
                  {learned} из {TOPICS.length}
                </span>
              </div>
              <div className="progress" aria-hidden="true">
                <span style={{ transform: `scaleX(${pct})` }} />
              </div>
            </div>
          </div>
          <MiniCluster />
        </section>

        <section className="entry-grid" aria-label="Режимы изучения">
          {ENTRY.map((e) => (
            <Link key={e.to} to={e.to} className="entry card">
              <span className="entry-icon">
                <Icon name={e.icon} size={22} />
              </span>
              <strong>{e.title}</strong>
              <span className="muted">{e.text}</span>
              <span className="entry-go">
                Перейти <Icon name="next" size={14} />
              </span>
            </Link>
          ))}
        </section>

        <section className="home-flows">
          <div className="section-head">
            <h2>Симуляции</h2>
            <Link to="/sim" type="nav-lateral">
              Все сценарии →
            </Link>
          </div>
          <div className="flow-strip">
            {FLOWS_META.slice(0, 3).map((f) => (
              <Link key={f.id} to={`/sim/${f.id}`} className="flow-card card">
                <Icon name="sim" />
                <strong translate="no">{f.title}</strong>
                <span className="muted">{f.summary}</span>
              </Link>
            ))}
          </div>
        </section>

        {GROUP_ORDER.map((g) => (
          <section key={g} className="home-group">
            <div className="section-head">
              <h2>{GROUP_TITLES[g]}</h2>
            </div>
            <div className="module-grid">
              {SECTIONS.filter((s) => s.group === g).map((s) => {
                const topics = topicsOfSection(s.id)
                const done = topics.filter((t) => progress.learned.includes(t.id)).length
                return (
                  <div key={s.id} className="module card" style={{ ['--c' as string]: `var(${s.color})` }}>
                    <div className="module-head">
                      <span className="module-dot" aria-hidden="true" />
                      <h3>{s.title}</h3>
                      <span className="num muted module-count">
                        {done}/{topics.length}
                      </span>
                    </div>
                    <p className="muted">{s.description}</p>
                    <ul className="module-topics">
                      {topics.map((t) => (
                        <li key={t.id}>
                          <Link
                            to={`/topic/${t.id}`}
                            className={`module-topic${progress.learned.includes(t.id) ? ' is-done' : ''}`}
                            onMouseEnter={() => preloadTopic(t.id)}
                          >
                            <span translate="no">{t.title}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </PageTransition>
  )
}

const CP: { id: string; label: string }[] = [
  { id: 'api-server', label: 'API Server' },
  { id: 'etcd', label: 'etcd' },
  { id: 'scheduler', label: 'Scheduler' },
  { id: 'controller-manager', label: 'Controllers' },
]

/** Мини-кластер в hero: каждый блок — ссылка на тему. */
function MiniCluster() {
  return (
    <div className="mini-cluster card" aria-label="Схема кластера">
      <div className="mc-zone mc-cp">
        <span className="mc-zone-title">Control Plane</span>
        <div className="mc-row">
          {CP.map((c) => (
            <Link key={c.id} to={`/topic/${c.id}`} className="mc-item" onMouseEnter={() => preloadTopic(c.id)}>
              {c.label}
            </Link>
          ))}
        </div>
      </div>
      <div className="mc-wires" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className="mc-nodes">
        {[1, 2, 3].map((n) => (
          <div key={n} className="mc-zone mc-node">
            <span className="mc-zone-title">worker-{n}</span>
            <Link to="/topic/kubelet" className="mc-item mc-small">
              kubelet
            </Link>
            <div className="mc-pods">
              {Array.from({ length: n === 2 ? 3 : 2 }, (_, i) => (
                <Link
                  key={i}
                  to="/topic/pod"
                  className="mc-pod"
                  style={{ animationDelay: `${(n * 3 + i) * 0.35}s` }}
                  aria-label={`Pod ${i + 1} на worker-${n}`}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mc-foot">
        <Link to="/topic/ingress" className="mc-chip">
          Ingress
        </Link>
        <Link to="/topic/service" className="mc-chip">
          Service
        </Link>
        <Link to="/topic/storage" className="mc-chip">
          PVC
        </Link>
        <Link to="/topic/configmap-secret" className="mc-chip">
          ConfigMap
        </Link>
        <Link to="/topic/autoscaling" className="mc-chip">
          HPA
        </Link>
      </div>
    </div>
  )
}
