import { useEffect, useState } from 'react'

const OFFSET = 120 // высота топбара + запас

/**
 * Подсветка текущего раздела в оглавлении: активен последний раздел, чей верх прошёл линию OFFSET.
 * Layout читается в обработчике scroll (passive, rAF), а не в рендере (client-passive-event-listeners).
 */
export function useActiveHeading(ids: string[]): string | null {
  const [active, setActive] = useState<string | null>(ids[0] ?? null)
  const key = ids.join('|')

  useEffect(() => {
    const list = key.split('|')
    let frame = 0
    const update = () => {
      frame = 0
      let current = list[0] ?? null
      for (const id of list) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top - OFFSET <= 0) current = id
      }
      // У самого низа страницы — последний раздел
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = list[list.length - 1]
      setActive(current)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [key])

  return active
}

export function scrollToId(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}
