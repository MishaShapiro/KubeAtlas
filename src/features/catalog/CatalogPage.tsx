import { startTransition, useState } from 'react'
import { Link, replaceQuery, useRouter } from '../../app/router'
import { useProgress } from '../../app/progress'
import { SECTIONS, getSection, parseSectionId } from '../../content/sections'
import { LEVEL_LABEL, TOPICS } from '../../content/meta'
import { preloadTopic } from '../../content/loadTopics'
import type { Level, SectionId } from '../../content/types'
import { PageTransition } from '../../components/layout/PageTransition'
import { Icon } from '../../components/ui/Icon'

const LEVELS: (Level | 'all')[] = ['all', 'basic', 'middle']

export default function CatalogPage() {
  const { location } = useRouter()
  const progress = useProgress()
  // Фильтр раздела живёт в URL (?s=), чтобы ссылку можно было отправить
  const [section, setSection] = useState<SectionId | 'all'>(() => parseSectionId(location.query.get('s')) ?? 'all')
  const [level, setLevel] = useState<Level | 'all'>('all')

  const pick = (s: SectionId | 'all') => {
    replaceQuery({ s: s === 'all' ? null : s })
    startTransition(() => setSection(s))
  }

  const visible = TOPICS.filter((t) => (section === 'all' || t.section === section) && (level === 'all' || t.level === level))

  return (
    <PageTransition>
      <div className="page page-wide">
        <header className="page-head">
          <span className="eyebrow">Справочник</span>
          <h1>Все темы</h1>
          <p>
            {TOPICS.length} тем по Kubernetes, Docker, Linux и CI/CD. Каждая — теория, YAML с разбором, команды,
            типичные проблемы и чек-лист.
          </p>
        </header>

        <div className="filters" role="toolbar" aria-label="Фильтры">
          <button className="chip" aria-pressed={section === 'all'} onClick={() => pick('all')}>
            Все разделы
          </button>
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              className="chip"
              aria-pressed={section === s.id}
              style={{ ['--c' as string]: `var(${s.color})` }}
              onClick={() => pick(s.id)}
            >
              <span className="dot" aria-hidden="true" />
              {s.short}
            </button>
          ))}
        </div>
        <div className="filters filters-sub" role="toolbar" aria-label="Уровень">
          {LEVELS.map((l) => (
            <button key={l} className="chip" aria-pressed={level === l} onClick={() => setLevel(l)}>
              {l === 'all' ? 'Любой уровень' : LEVEL_LABEL[l]}
            </button>
          ))}
          <span className="muted num filters-count">Найдено: {visible.length}</span>
        </div>

        {visible.length === 0 ? (
          <p className="muted">По этим фильтрам тем пока нет.</p>
        ) : (
          <div className="catalog-grid">
            {visible.map((t) => {
              const sec = getSection(t.section)
              const learned = progress.learned.includes(t.id)
              return (
                <Link
                  key={t.id}
                  to={`/topic/${t.id}`}
                  className="topic-card card"
                  style={{ ['--c' as string]: `var(${sec.color})` }}
                  onMouseEnter={() => preloadTopic(t.id)}
                >
                  <span className="topic-card-top">
                    <span className="badge badge-dot">{sec.short}</span>
                    <span className={`badge badge-level-${t.level}`}>{LEVEL_LABEL[t.level]}</span>
                    {learned ? (
                      <span className="topic-card-done" aria-label="Изучено">
                        <Icon name="check" size={14} />
                      </span>
                    ) : null}
                  </span>
                  <strong translate="no">{t.title}</strong>
                  <span className="muted">{t.summary}</span>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </PageTransition>
  )
}
