import { startTransition, useDeferredValue, useState } from 'react'
import { replaceQuery, useRouter } from '../../app/router'
import { progressActions, useProgress, type InterviewMark } from '../../app/progress'
import {
  INTERVIEW,
  INTERVIEW_CATEGORIES,
  INTERVIEW_LEVELS,
  parseInterviewCategory,
  parseInterviewLevel,
} from '../../content/interview'
import type { InterviewCategory, InterviewLevel } from '../../content/types'
import { PageTransition } from '../../components/layout/PageTransition'
import { Icon } from '../../components/ui/Icon'
import { Flashcards } from './Flashcards'
import { QuestionCard } from './QuestionCard'

type Status = 'all' | 'new' | 'review' | 'known'
type Mode = 'list' | 'cards'

const STATUSES: { id: Status; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'new', label: 'Без отметки' },
  { id: 'review', label: 'Повторить' },
  { id: 'known', label: 'Знаю' },
]

const CATEGORY_IDS = Object.keys(INTERVIEW_CATEGORIES) as InterviewCategory[]

// Поисковый индекс строится один раз на модуль (js-cache-function-results)
const HAYSTACK = new Map(INTERVIEW.map((q) => [q.id, `${q.q} ${q.a.join(' ')}`.toLowerCase()]))

const LEVEL_COUNT = new Map<InterviewLevel, number>()
for (const q of INTERVIEW) LEVEL_COUNT.set(q.level, (LEVEL_COUNT.get(q.level) ?? 0) + 1)

function parseStatus(v: string | null): Status {
  return v === 'new' || v === 'review' || v === 'known' ? v : 'all'
}

function matchesStatus(status: Status, mark: InterviewMark | undefined) {
  if (status === 'all') return true
  if (status === 'new') return mark === undefined
  return mark === status
}

export default function InterviewPage() {
  const { location } = useRouter()
  const progress = useProgress()
  const marks = progress.interview

  // Фильтры живут в URL, чтобы ссылкой можно было поделиться (?level=middle&cat=k8s&mode=cards)
  const [level, setLevel] = useState<InterviewLevel | 'all'>(() => parseInterviewLevel(location.query.get('level')) ?? 'all')
  const [cat, setCat] = useState<InterviewCategory | 'all'>(() => parseInterviewCategory(location.query.get('cat')) ?? 'all')
  const [status, setStatus] = useState<Status>(() => parseStatus(location.query.get('status')))
  const [mode, setMode] = useState<Mode>(() => (location.query.get('mode') === 'cards' ? 'cards' : 'list'))
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)

  const pickLevel = (v: InterviewLevel | 'all') => {
    replaceQuery({ level: v === 'all' ? null : v, cat: null })
    startTransition(() => {
      setLevel(v)
      setCat('all')
    })
  }
  const pickCat = (v: InterviewCategory | 'all') => {
    replaceQuery({ cat: v === 'all' ? null : v })
    startTransition(() => setCat(v))
  }
  const pickStatus = (v: Status) => {
    replaceQuery({ status: v === 'all' ? null : v })
    startTransition(() => setStatus(v))
  }
  const pickMode = (v: Mode) => {
    replaceQuery({ mode: v === 'list' ? null : v })
    setMode(v)
  }

  // Область = уровень + тема (без статуса и поиска) — по ней считается прогресс
  const byLevel = level === 'all' ? INTERVIEW : INTERVIEW.filter((q) => q.level === level)
  const scope = cat === 'all' ? byLevel : byLevel.filter((q) => q.cat === cat)
  const catCount = new Map<InterviewCategory, number>()
  for (const q of byLevel) catCount.set(q.cat, (catCount.get(q.cat) ?? 0) + 1)

  const words = deferredQuery.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const visible = scope.filter(
    (q) => matchesStatus(status, marks[q.id]) && words.every((w) => HAYSTACK.get(q.id)?.includes(w)),
  )

  let known = 0
  let review = 0
  for (const q of scope) {
    const m = marks[q.id]
    if (m === 'known') known++
    else if (m === 'review') review++
  }
  const pct = scope.length ? known / scope.length : 0

  const resetScope = () => {
    if (window.confirm(`Сбросить отметки у ${scope.length} вопросов текущей выборки?`)) {
      progressActions.resetInterview(scope.map((q) => q.id))
    }
  }

  return (
    <PageTransition>
      <div className="page iv-page">
        <header className="page-head">
          <span className="eyebrow">Тренажёр собеседований</span>
          <h1>Вопросы с собеседований DevOps</h1>
          <p>
            {INTERVIEW.length} реальных вопросов уровня Junior, Middle и Senior. Сначала ответьте сами — вслух или на
            бумаге, — затем откройте ответ, сравните и отметьте: «Знаю» или «Повторить». Прогресс хранится в браузере.
          </p>
        </header>

        <section className="iv-progress card" aria-label="Прогресс по выборке">
          <div className="iv-progress-row">
            <span>
              Знаю <strong className="num">{known}</strong> из <span className="num">{scope.length}</span>
            </span>
            <span className="muted num">Повторить: {review}</span>
            {known + review > 0 ? (
              <button type="button" className="btn btn-ghost btn-sm" onClick={resetScope}>
                Сбросить отметки
              </button>
            ) : null}
          </div>
          <div className="progress" aria-hidden="true">
            <span style={{ transform: `scaleX(${pct})`, ['--c' as string]: 'var(--ok)' }} />
          </div>
        </section>

        <div className="filters" role="toolbar" aria-label="Уровень">
          <button type="button" className="chip" aria-pressed={level === 'all'} onClick={() => pickLevel('all')}>
            Все уровни <span className="num muted">{INTERVIEW.length}</span>
          </button>
          {INTERVIEW_LEVELS.map((l) => (
            <button
              key={l.id}
              type="button"
              className={`chip iv-chip-${l.id}`}
              aria-pressed={level === l.id}
              title={l.hint}
              onClick={() => pickLevel(l.id)}
            >
              <span className="dot" aria-hidden="true" />
              {l.title} <span className="num muted">{LEVEL_COUNT.get(l.id) ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="filters filters-sub" role="toolbar" aria-label="Тема">
          <button type="button" className="chip" aria-pressed={cat === 'all'} onClick={() => pickCat('all')}>
            Все темы
          </button>
          {CATEGORY_IDS.filter((c) => catCount.has(c)).map((c) => (
            <button key={c} type="button" className="chip" aria-pressed={cat === c} onClick={() => pickCat(c)}>
              {INTERVIEW_CATEGORIES[c]} <span className="num muted">{catCount.get(c)}</span>
            </button>
          ))}
        </div>

        <div className="iv-toolbar">
          <label className="iv-search">
            <Icon name="search" size={16} />
            <input
              type="search"
              name="iv-search"
              autoComplete="off"
              spellCheck={false}
              placeholder="Поиск: inode, rebase, terraform state…"
              aria-label="Поиск по вопросам и ответам"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="iv-seg" role="group" aria-label="Статус">
            {STATUSES.map((s) => (
              <button key={s.id} type="button" className="chip" aria-pressed={status === s.id} onClick={() => pickStatus(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
          <div className="iv-seg" role="group" aria-label="Режим">
            <button type="button" className="chip" aria-pressed={mode === 'list'} onClick={() => pickMode('list')}>
              <Icon name="book" size={14} />
              Список
            </button>
            <button type="button" className="chip" aria-pressed={mode === 'cards'} onClick={() => pickMode('cards')}>
              <Icon name="quiz" size={14} />
              Карточки
            </button>
          </div>
        </div>
        <p className="muted num iv-found" aria-live="polite">
          Найдено: {visible.length}
        </p>

        {mode === 'cards' ? (
          <Flashcards
            key={`${level}|${cat}|${status}|${deferredQuery}`}
            entries={visible}
            marks={marks}
            onReviewOnly={() => pickStatus('review')}
          />
        ) : visible.length === 0 ? (
          <p className="muted">По этим фильтрам вопросов нет — попробуйте снять фильтр статуса или изменить поиск.</p>
        ) : (
          <div className="iv-list">
            {visible.map((q) => (
              <QuestionCard key={q.id} entry={q} mark={marks[q.id]} />
            ))}
          </div>
        )}
      </div>
    </PageTransition>
  )
}
