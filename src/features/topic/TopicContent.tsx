import { Link } from '../../app/router'
import { progressActions, useProgress } from '../../app/progress'
import { TOPIC_BY_ID } from '../../content/meta'
import { getSection } from '../../content/sections'
import { preloadTopic } from '../../content/loadTopics'
import type { CommandGroup, Pitfall, TopicBody, TopicMeta } from '../../content/types'
import { Blocks } from '../../components/blocks/Blocks'
import { Rich } from '../../components/blocks/Rich'
import { CopyButton } from '../../components/code/CopyButton'
import { HighlightedLines } from '../../components/code/HighlightedLines'
import { Icon } from '../../components/ui/Icon'
import { scrollToId, useActiveHeading } from './useActiveHeading'

type Props = { meta: TopicMeta; body: TopicBody; flowTitle?: string }

export function TopicContent({ meta, body, flowTitle }: Props) {
  const toc = [
    { id: 'use-cases', title: 'Где используется' },
    ...body.sections.map((s) => ({ id: s.id, title: s.title })),
    ...(body.commands.length ? [{ id: 'commands', title: 'Команды' }] : []),
    ...(body.pitfalls.length ? [{ id: 'pitfalls', title: 'Типичные проблемы' }] : []),
    { id: 'checklist', title: 'Вопросы с собеседования' },
    ...(body.lab ? [{ id: 'lab', title: 'Лабораторная' }] : []),
  ]
  const active = useActiveHeading(toc.map((t) => t.id))

  return (
    <div className="topic-layout">
      <div className="topic-main">
        {body.flow ? (
          <Link to={`/sim/${body.flow}`} className="topic-flow card">
            <span className="topic-flow-icon">
              <Icon name="sim" size={22} />
            </span>
            <span>
              <span className="eyebrow">Интерактивная симуляция</span>
              <strong>{flowTitle ?? 'Открыть симулятор'}</strong>
              <span className="muted">Пошагово посмотреть, что происходит внутри кластера</span>
            </span>
            <Icon name="next" />
          </Link>
        ) : null}

        <section id="use-cases" className="topic-section">
          <h2>Где используется</h2>
          <ul className="use-cases">
            {body.useCases.map((u, i) => (
              <li key={i}>
                <Icon name="target" size={16} />
                <span>
                  <Rich text={u} />
                </span>
              </li>
            ))}
          </ul>
        </section>

        {body.sections.map((s, i) => (
          <section key={s.id} id={s.id} className="topic-section">
            <h2>
              <span className="topic-section-num num">{i + 1}.</span> {s.title}
            </h2>
            <Blocks blocks={s.blocks} />
          </section>
        ))}

        {body.commands.length ? (
          <section id="commands" className="topic-section">
            <h2>
              <Icon name="terminal" /> Команды
            </h2>
            {body.commands.map((g) => (
              <CommandTable key={g.title} group={g} />
            ))}
          </section>
        ) : null}

        {body.pitfalls.length ? (
          <section id="pitfalls" className="topic-section">
            <h2>
              <Icon name="alert" /> Типичные проблемы в production
            </h2>
            <div className="pitfalls">
              {body.pitfalls.map((p) => (
                <PitfallCard key={p.title} pitfall={p} />
              ))}
            </div>
          </section>
        ) : null}

        <section id="checklist" className="topic-section">
          <Checklist topicId={meta.id} items={body.checklist} />
        </section>

        {body.lab ? (
          <section id="lab" className="topic-section">
            <h2>
              <Icon name="flask" /> Лабораторная работа
            </h2>
            <div className="lab card">
              <p className="lab-goal">
                <strong>Задача:</strong> <Rich text={body.lab.goal} />
              </p>
              <ol className="lab-steps">
                {body.lab.steps.map((s, i) => (
                  <li key={i}>
                    <Rich text={s} />
                  </li>
                ))}
              </ol>
            </div>
          </section>
        ) : null}

        <footer className="topic-foot">
          {body.related.length ? (
            <div>
              <h3>Связанные темы</h3>
              <div className="related">
                {body.related.map((rid) => {
                  const r = TOPIC_BY_ID.get(rid)
                  if (!r) return null
                  const sec = getSection(r.section)
                  return (
                    <Link
                      key={rid}
                      to={`/topic/${rid}`}
                      className="related-card"
                      style={{ ['--c' as string]: `var(${sec.color})` }}
                      onMouseEnter={() => preloadTopic(rid)}
                    >
                      <span className="badge badge-dot">{sec.short}</span>
                      <strong translate="no">{r.title}</strong>
                    </Link>
                  )
                })}
              </div>
            </div>
          ) : null}
          {body.docs.length ? (
            <div>
              <h3>Документация</h3>
              <ul className="docs">
                {body.docs.map((d) => (
                  <li key={d.url}>
                    <a href={d.url} target="_blank" rel="noreferrer">
                      {d.title} <Icon name="external" size={13} />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </footer>
      </div>

      <aside className="toc" aria-label="Оглавление">
        <div className="toc-inner">
          <span className="eyebrow">На странице</span>
          <ul>
            {toc.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  className={`toc-link${active === t.id ? ' is-active' : ''}`}
                  aria-current={active === t.id ? 'location' : undefined}
                  onClick={() => scrollToId(t.id)}
                >
                  {t.title}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  )
}

function CommandTable({ group }: { group: CommandGroup }) {
  return (
    <div className="cmd-group">
      <h3>{group.title}</h3>
      <ul className="cmd-list">
        {group.commands.map((c) => (
          <li key={c.cmd} className="cmd">
            <div className="cmd-code">
              <pre translate="no">
                <HighlightedLines lines={c.cmd.split('\n')} lang="bash" />
              </pre>
              <CopyButton text={c.cmd} />
            </div>
            <p className="cmd-desc">
              <Rich text={c.desc} />
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}

function PitfallCard({ pitfall }: { pitfall: Pitfall }) {
  return (
    <details className={`pitfall sev-${pitfall.severity}`}>
      <summary>
        <span className="pitfall-title" translate="no">
          {pitfall.title}
        </span>
        <span className={`badge ${pitfall.severity === 'critical' ? 'badge-crit' : 'badge-warn'}`}>
          {pitfall.severity === 'critical' ? 'Критично' : 'Требует проверки'}
        </span>
        <Icon name="chevron" size={16} className="pitfall-chev" />
      </summary>
      <div className="pitfall-body">
        <p>
          <span className="pitfall-label">Симптом</span>
          <Rich text={pitfall.symptom} />
        </p>
        <div>
          <span className="pitfall-label">Диагностика</span>
          <pre className="pitfall-cmd" translate="no">
            <HighlightedLines lines={pitfall.diagnose} lang="bash" />
          </pre>
        </div>
        <p>
          <span className="pitfall-label">Что делать</span>
          <Rich text={pitfall.fix} />
        </p>
      </div>
    </details>
  )
}

function Checklist({ topicId, items }: { topicId: string; items: string[] }) {
  const progress = useProgress()
  const done = progress.checks[topicId] ?? []
  const pct = items.length ? done.length / items.length : 0
  return (
    <div className="checklist card">
      <div className="checklist-head">
        <h2>Вопросы с собеседования</h2>
        <span className="num muted">
          {done.length}/{items.length}
        </span>
      </div>
      <p className="checklist-hint muted">
        Так спрашивают на собеседованиях Middle DevOps. Отметьте вопрос, если можете ответить на него своими словами.
        Ответы и ещё сотни вопросов — в <Link to="/interview">тренажёре собеседований</Link>.
      </p>
      <div className="progress" aria-hidden="true">
        <span style={{ transform: `scaleX(${pct})`, ['--c' as string]: 'var(--ok)' }} />
      </div>
      <ul className="checklist-items">
        {items.map((it, i) => {
          const checked = done.includes(i)
          return (
            <li key={i}>
              <label className={checked ? 'is-checked' : undefined}>
                <input type="checkbox" checked={checked} onChange={() => progressActions.toggleCheck(topicId, i)} />
                <span className="check-box" aria-hidden="true">
                  {checked ? <Icon name="check" size={12} /> : null}
                </span>
                <span>
                  <Rich text={it} />
                </span>
              </label>
            </li>
          )
        })}
      </ul>
      {done.length > 0 ? (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => {
            if (window.confirm('Сбросить отметки чек-листа по этой теме?')) progressActions.resetChecks(topicId)
          }}>
          Сбросить прогресс
        </button>
      ) : null}
    </div>
  )
}
