import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useRouter } from '../../app/router'
import { TOPICS } from '../../content/meta'
import { FLOWS_META } from '../../content/flowsMeta'
import { SECTION_BY_ID } from '../../content/sections'
import { preloadTopic } from '../../content/loadTopics'
import { Icon, type IconName } from '../ui/Icon'

type Entry = { id: string; to: string; title: string; sub: string; tag: string; icon: IconName; haystack: string }

// Индекс собирается один раз на модуль (js-cache-function-results).
const RAW: Omit<Entry, 'haystack'>[] = [
  { id: 'p-map', to: '/map', title: 'Карта кластера', sub: 'Все компоненты на одной схеме', tag: 'Раздел', icon: 'map' },
  { id: 'p-sim', to: '/sim', title: 'Симулятор запросов', sub: 'Пошаговые сценарии', tag: 'Раздел', icon: 'sim' },
  { id: 'p-road', to: '/roadmap', title: 'Roadmap', sub: 'План обучения Middle DevOps', tag: 'Раздел', icon: 'route' },
  { id: 'p-cat', to: '/topics', title: 'Справочник', sub: 'Все темы по разделам', tag: 'Раздел', icon: 'book' },
  { id: 'p-iv', to: '/interview', title: 'Тренажёр собеседований', sub: 'Вопросы Junior / Middle / Senior со скрытыми ответами', tag: 'Раздел', icon: 'quiz' },
  { id: 'p-iv-cards', to: '/interview?level=middle&mode=cards', title: 'Карточки: вопросы Middle', sub: 'Проверить себя по одному вопросу', tag: 'Тренажёр', icon: 'quiz' },
  ...TOPICS.map((t) => ({
    id: `t-${t.id}`,
    to: `/topic/${t.id}`,
    title: t.title,
    sub: t.summary,
    tag: SECTION_BY_ID.get(t.section)?.short ?? '',
    icon: 'layers' as const,
  })),
  ...FLOWS_META.map((f) => ({
    id: `f-${f.id}`,
    to: `/sim/${f.id}`,
    title: f.title,
    sub: f.summary,
    tag: 'Симуляция',
    icon: 'sim' as const,
  })),
]
const ENTRIES: Entry[] = RAW.map((e) => ({ ...e, haystack: `${e.title} ${e.sub} ${e.tag}`.toLowerCase() }))

const TAGS = new Map(TOPICS.map((t) => [`t-${t.id}`, t.tags.join(' ')]))

function search(q: string): Entry[] {
  const query = q.trim().toLowerCase()
  if (!query) return ENTRIES.slice(0, 12)
  const words = query.split(/\s+/)
  return ENTRIES.filter((e) => {
    const text = `${e.haystack} ${TAGS.get(e.id) ?? ''}`
    return words.every((w) => text.includes(w))
  }).slice(0, 30)
}

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  // Глобальный хоткей — один слушатель (client-event-listeners)
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        onOpenChange(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onOpenChange])

  return open ? <PaletteDialog onClose={() => onOpenChange(false)} /> : null
}

function PaletteDialog({ onClose }: { onClose: () => void }) {
  const { navigate } = useRouter()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const results = search(query)
  const current = Math.min(active, Math.max(results.length - 1, 0))

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    inputRef.current?.focus()
    return () => prev?.focus?.()
  }, [])

  const go = (e: Entry | undefined) => {
    if (!e) return
    onClose()
    navigate(e.to)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => Math.min(i + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      go(results[current])
    }
  }

  return (
    <div className="palette-scrim" onMouseDown={onClose}>
      <div
        className="palette"
        role="dialog"
        aria-modal="true"
        aria-label="Поиск"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <div className="palette-field">
          <Icon name="search" />
          <input
            ref={inputRef}
            className="palette-input"
            name="search"
            autoComplete="off"
            spellCheck={false}
            placeholder="Pod, readiness, helm, iptables…"
            aria-label="Поиск по темам и симуляциям"
            aria-controls="palette-list"
            aria-activedescendant={results[current] ? `pal-${results[current].id}` : undefined}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActive(0)
            }}
          />
          <kbd>Esc</kbd>
        </div>
        {results.length === 0 ? (
          <p className="palette-empty">Ничего не найдено. Попробуйте английский термин: «ingress», «oom», «rbac».</p>
        ) : (
          <ul className="palette-list" id="palette-list" role="listbox">
            {results.map((r, i) => (
              <li
                key={r.id}
                id={`pal-${r.id}`}
                role="option"
                aria-selected={i === current}
                className={`pal-option${i === current ? ' is-active' : ''}`}
                onMouseMove={() => setActive(i)}
                onMouseEnter={() => r.id.startsWith('t-') && preloadTopic(r.id.slice(2))}
                onClick={() => go(r)}
              >
                <Icon name={r.icon} size={16} />
                <span className="pal-text">
                  <span className="pal-name" translate="no">
                    {r.title}
                  </span>
                  <span className="pal-sub">{r.sub}</span>
                </span>
                <span className="pal-tag">{r.tag}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="palette-foot">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> выбор
          </span>
          <span>
            <kbd>Enter</kbd> открыть
          </span>
        </div>
      </div>
    </div>
  )
}
