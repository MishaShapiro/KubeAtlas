import { useState } from 'react'
import { Link, useRouter } from '../../app/router'
import { useProgress } from '../../app/progress'
import { GROUP_ORDER, GROUP_TITLES, SECTIONS } from '../../content/sections'
import { TOPIC_BY_ID, topicsOfSection } from '../../content/meta'
import { preloadTopic } from '../../content/loadTopics'
import type { SectionId } from '../../content/types'
import { Icon, type IconName } from '../ui/Icon'

const NAV: { to: string; label: string; icon: IconName; match: (p: string) => boolean }[] = [
  { to: '/', label: 'Главная', icon: 'home', match: (p) => p === '/' },
  { to: '/map', label: 'Карта кластера', icon: 'map', match: (p) => p.startsWith('/map') },
  { to: '/sim', label: 'Симулятор запросов', icon: 'sim', match: (p) => p.startsWith('/sim') },
  { to: '/roadmap', label: 'Roadmap', icon: 'route', match: (p) => p.startsWith('/roadmap') },
  { to: '/interview', label: 'Тренажёр собеседований', icon: 'quiz', match: (p) => p.startsWith('/interview') },
  { to: '/topics', label: 'Справочник', icon: 'book', match: (p) => p.startsWith('/topics') },
]

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { location } = useRouter()
  const progress = useProgress()
  const activeTopic = location.segments[0] === 'topic' ? location.segments[1] : undefined
  const activeSection = activeTopic ? TOPIC_BY_ID.get(activeTopic)?.section : undefined
  // 'none' — пользователь явно свернул все разделы
  const [expanded, setExpanded] = useState<SectionId | 'none' | null>(null)
  const openSection = expanded === 'none' ? null : (expanded ?? activeSection ?? null)

  return (
    <>
      <div className={`scrim${open ? ' is-open' : ''}`} onClick={onClose} aria-hidden="true" />
      <nav
        className={`sidebar${open ? ' is-open' : ''}`}
        aria-label="Навигация"
        style={{ viewTransitionName: 'site-sidebar' }}
      >
        <div className="sidebar-head">
          <span className="eyebrow">Навигация</span>
          <button className="btn btn-ghost btn-icon btn-sm sidebar-close" onClick={onClose} aria-label="Закрыть меню">
            <Icon name="close" size={16} />
          </button>
        </div>
        <ul className="nav-list">
          {NAV.map((n) => {
            const active = n.match(location.path)
            return (
              <li key={n.to}>
                <Link
                  to={n.to}
                  type="nav-lateral"
                  className={`nav-link${active ? ' is-active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                  onNavigate={onClose}
                >
                  <Icon name={n.icon} size={17} />
                  {n.label}
                </Link>
              </li>
            )
          })}
        </ul>

        {GROUP_ORDER.map((g) => (
          <div className="nav-group" key={g}>
            <div className="nav-group-title">{GROUP_TITLES[g]}</div>
            <ul className="nav-sections">
              {SECTIONS.filter((s) => s.group === g).map((s) => {
                const topics = topicsOfSection(s.id)
                const done = topics.filter((t) => progress.learned.includes(t.id)).length
                const isOpen = openSection === s.id
                return (
                  <li key={s.id} style={{ ['--c' as string]: `var(${s.color})` }}>
                    <button
                      className={`nav-section${isOpen ? ' is-open' : ''}`}
                      aria-expanded={isOpen}
                      onClick={() => setExpanded(isOpen ? 'none' : s.id)}
                    >
                      <span className="dot" aria-hidden="true" />
                      <span className="nav-section-title">{s.title}</span>
                      <span className="nav-count num">
                        {done}/{topics.length}
                      </span>
                      <Icon name="chevron" size={14} className="nav-chev" />
                    </button>
                    {isOpen ? (
                      <ul className="nav-topics">
                        {topics.map((t) => {
                          const active = t.id === activeTopic
                          const learned = progress.learned.includes(t.id)
                          return (
                            <li key={t.id}>
                              <Link
                                to={`/topic/${t.id}`}
                                className={`nav-topic${active ? ' is-active' : ''}`}
                                aria-current={active ? 'page' : undefined}
                                onNavigate={onClose}
                                onMouseEnter={() => preloadTopic(t.id)}
                              >
                                <span
                                  className={`nav-topic-mark${learned ? ' is-done' : ''}`}
                                  aria-hidden="true"
                                >
                                  {learned ? <Icon name="check" size={11} /> : null}
                                </span>
                                <span translate="no">{t.title}</span>
                              </Link>
                            </li>
                          )
                        })}
                      </ul>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>
    </>
  )
}
