import { useLayoutEffect, useRef, useState } from 'react'

type Line = { id: string; d: string }

/**
 * Рисует связи выбранного элемента карты. Геометрия измеряется в layout-эффекте
 * (не в рендере) и пересчитывается через ResizeObserver.
 * Контейнер берём как parentElement собственного <svg>: ref родителя в момент
 * layout-эффекта ребёнка ещё не привязан.
 */
export function MapLinks({ from, to }: { from: string | null; to: ReadonlySet<string> }) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [lines, setLines] = useState<Line[]>([])
  const targets = [...to].sort().join(',')

  useLayoutEffect(() => {
    const root = svgRef.current?.parentElement
    if (!root || !from) {
      setLines([])
      return
    }
    const measure = () => {
      const base = root.getBoundingClientRect()
      const src = root.querySelector<HTMLElement>(`[data-map-id="${from}"]`)
      if (!src) return setLines([])
      const a = src.getBoundingClientRect()
      const ax = a.left + a.width / 2 - base.left
      const ay = a.top + a.height / 2 - base.top
      const next: Line[] = []
      for (const id of targets.split(',').filter(Boolean)) {
        const el = root.querySelector<HTMLElement>(`[data-map-id="${id}"]`)
        if (!el) continue
        const b = el.getBoundingClientRect()
        const bx = b.left + b.width / 2 - base.left
        const by = b.top + b.height / 2 - base.top
        const my = (ay + by) / 2
        next.push({
          id,
          d: `M${ax.toFixed(1)} ${ay.toFixed(1)} C${ax.toFixed(1)} ${my.toFixed(1)} ${bx.toFixed(1)} ${my.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`,
        })
      }
      setLines(next)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(root)
    return () => ro.disconnect()
  }, [from, targets])

  return (
    <svg className="map-links" aria-hidden="true" ref={svgRef}>
      {lines.map((l) => (
        <path key={`${from}-${l.id}`} d={l.d} className="map-link" />
      ))}
    </svg>
  )
}
