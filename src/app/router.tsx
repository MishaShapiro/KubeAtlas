import {
  addTransitionType,
  createContext,
  startTransition,
  use,
  useEffect,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from 'react'

/**
 * Минимальный hash-роутер. Навигация идёт через startTransition + addTransitionType,
 * поэтому <ViewTransition> на страницах получает тип перехода (nav-forward / nav-back / nav-lateral).
 */

export type NavType = 'nav-forward' | 'nav-back' | 'nav-lateral'

export type Location = {
  path: string
  segments: string[]
  query: URLSearchParams
}

type RouterValue = {
  location: Location
  navigate: (to: string, opts?: { type?: NavType; replace?: boolean }) => void
}

function parse(hash: string): Location {
  const raw = hash.replace(/^#/, '') || '/'
  const [pathPart, queryPart = ''] = raw.split('?')
  const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`
  return {
    path,
    segments: path.split('/').filter(Boolean),
    query: new URLSearchParams(queryPart),
  }
}

const RouterContext = createContext<RouterValue | null>(null)

export function RouterProvider({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState(() => parse(window.location.hash))

  useEffect(() => {
    const onPop = () => {
      startTransition(() => {
        addTransitionType('nav-back')
        setLocation(parse(window.location.hash))
      })
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const navigate: RouterValue['navigate'] = (to, opts = {}) => {
    const url = `#${to}`
    if (opts.replace) window.history.replaceState(null, '', url)
    else window.history.pushState(null, '', url)
    startTransition(() => {
      addTransitionType(opts.type ?? 'nav-forward')
      setLocation(parse(url))
    })
    if (!opts.replace) window.scrollTo({ top: 0 })
  }

  return <RouterContext value={{ location, navigate }}>{children}</RouterContext>
}

export function useRouter(): RouterValue {
  const ctx = use(RouterContext)
  if (!ctx) throw new Error('useRouter outside RouterProvider')
  return ctx
}

/** Тихо обновить query-параметры без перерисовки роутера (шаг симулятора, фильтр). */
export function replaceQuery(params: Record<string, string | null>) {
  const loc = parse(window.location.hash)
  for (const [k, v] of Object.entries(params)) {
    if (v === null) loc.query.delete(k)
    else loc.query.set(k, v)
  }
  const qs = loc.query.toString()
  window.history.replaceState(null, '', `#${loc.path}${qs ? `?${qs}` : ''}`)
}

type LinkProps = {
  to: string
  type?: NavType
  className?: string
  children?: ReactNode
  'aria-current'?: 'page' | undefined
  'aria-label'?: string
  title?: string
  onNavigate?: () => void
  onMouseEnter?: () => void
  onFocus?: () => void
  style?: CSSProperties
}

export function Link({ to, type, children, onNavigate, ...rest }: LinkProps) {
  const { navigate } = useRouter()
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    onNavigate?.()
    navigate(to, { type })
  }
  return (
    <a href={`#${to}`} onClick={onClick} {...rest}>
      {children}
    </a>
  )
}
