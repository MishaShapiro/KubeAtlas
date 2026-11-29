import { Suspense, ViewTransition, use } from 'react'
import { Link } from '../../app/router'
import { progressActions, useProgress } from '../../app/progress'
import { LEVEL_LABEL, TOPIC_BY_ID, TOPICS } from '../../content/meta'
import { getSection } from '../../content/sections'
import { loadTopic, preloadTopic } from '../../content/loadTopics'
import { FLOW_META_BY_ID } from '../../content/flowsMeta'
import type { TopicBody, TopicMeta } from '../../content/types'
import { PageTransition } from '../../components/layout/PageTransition'
import { Icon } from '../../components/ui/Icon'
import { Rich } from '../../components/blocks/Rich'
import { TopicContent } from './TopicContent'
import { NotFound } from '../../components/layout/NotFound'

export default function TopicPage({ id }: { id: string }) {
  const meta = TOPIC_BY_ID.get(id)
  if (!meta) return <NotFound what="Тема" />
  return (
    <PageTransition>
      <article className="page topic">
        <TopicHeader meta={meta} />
        <Suspense
          fallback={
            <ViewTransition exit="slide-down">
              <div className="loading">Загрузка темы…</div>
            </ViewTransition>
          }
        >
          <ViewTransition enter="slide-up" default="none">
            <TopicBodyLoader meta={meta} />
          </ViewTransition>
        </Suspense>
        <TopicPager id={meta.id} />
      </article>
    </PageTransition>
  )
}

function TopicHeader({ meta }: { meta: TopicMeta }) {
  const section = getSection(meta.section)
  const progress = useProgress()
  const learned = progress.learned.includes(meta.id)
  return (
    <header className="topic-head" style={{ ['--c' as string]: `var(${section.color})` }}>
      <nav className="crumbs" aria-label="Хлебные крошки">
        <Link to="/topics" type="nav-back">
          Справочник
        </Link>
        <Icon name="chevron" size={12} />
        <Link to={`/topics?s=${section.id}`} type="nav-back">
          {section.title}
        </Link>
      </nav>
      <div className="topic-title-row">
        <h1 translate="no">{meta.title}</h1>
        <span className={`badge badge-level-${meta.level}`}>{LEVEL_LABEL[meta.level]}</span>
      </div>
      <p className="topic-summary">
        <Rich text={meta.summary} />
      </p>
      <div className="topic-actions">
        <button
          className={`btn${learned ? ' btn-learned' : ' btn-primary'}`}
          onClick={() => progressActions.toggleLearned(meta.id)}
          aria-pressed={learned}
        >
          <Icon name="check" size={16} />
          {learned ? 'Изучено' : 'Отметить как изученную'}
        </button>
        <Link to={`/map?item=${meta.id}`} type="nav-lateral" className="btn">
          <Icon name="map" size={16} />
          На карте кластера
        </Link>
        <span className="topic-tags">
          {meta.tags.map((t) => (
            <span key={t} className="badge" translate="no">
              {t}
            </span>
          ))}
        </span>
      </div>
    </header>
  )
}

function TopicBodyLoader({ meta }: { meta: TopicMeta }) {
  const body = use(loadTopic(meta.id))
  if (!body) {
    return (
      <div className="topic-empty card">
        <Icon name="spark" />
        <p>Материал по этой теме ещё пишется. Каркас готов — тело темы добавляется в `src/content/topics`.</p>
      </div>
    )
  }
  return <TopicContent meta={meta} body={body} flowTitle={flowTitle(body)} />
}

function flowTitle(body: TopicBody): string | undefined {
  return body.flow ? FLOW_META_BY_ID.get(body.flow)?.title : undefined
}

function TopicPager({ id }: { id: string }) {
  const idx = TOPICS.findIndex((t) => t.id === id)
  const prev = TOPICS[idx - 1]
  const next = TOPICS[idx + 1]
  return (
    <nav className="topic-pager" aria-label="Соседние темы">
      {prev ? (
        <Link to={`/topic/${prev.id}`} type="nav-back" className="pager-link" onMouseEnter={() => preloadTopic(prev.id)}>
          <span className="muted">← Предыдущая</span>
          <strong translate="no">{prev.title}</strong>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link to={`/topic/${next.id}`} className="pager-link pager-next" onMouseEnter={() => preloadTopic(next.id)}>
          <span className="muted">Следующая →</span>
          <strong translate="no">{next.title}</strong>
        </Link>
      ) : null}
    </nav>
  )
}
