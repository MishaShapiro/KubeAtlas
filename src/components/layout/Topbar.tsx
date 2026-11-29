import { Link } from '../../app/router'
import { toggleTheme, useTheme } from '../../app/theme'
import { Icon } from '../ui/Icon'

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

export function Topbar({ onOpenMenu, onOpenSearch }: { onOpenMenu: () => void; onOpenSearch: () => void }) {
  const theme = useTheme()
  return (
    <header className="topbar" style={{ viewTransitionName: 'site-topbar' }}>
      <button className="btn btn-ghost btn-icon topbar-menu" onClick={onOpenMenu} aria-label="Открыть меню">
        <Icon name="menu" />
      </button>
      <Link to="/" type="nav-back" className="brand" aria-label="KubeAtlas — на главную">
        <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
          <path d="M16 2 28.5 8v16L16 30 3.5 24V8z" fill="#326ce5" />
          <circle cx="16" cy="16" r="5.5" fill="none" stroke="#fff" strokeWidth="2.2" />
          <path
            d="M16 6.5v4M16 21.5v4M7.8 11.2l3.5 2M20.7 18.8l3.5 2M7.8 20.8l3.5-2M20.7 13.2l3.5-2"
            stroke="#fff"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
        <span className="brand-text">
          Kube<b>Atlas</b>
        </span>
        <span className="badge brand-badge">Middle DevOps</span>
      </Link>
      <button className="search-btn" onClick={onOpenSearch} aria-label="Поиск по темам">
        <Icon name="search" size={16} />
        <span className="search-text">Поиск тем, команд…</span>
        <span className="search-kbd" aria-hidden="true">
          <kbd>{isMac ? '⌘' : 'Ctrl'}</kbd>
          <kbd>K</kbd>
        </span>
      </button>
      <div className="topbar-tools">
        <button
          className="btn btn-ghost btn-icon"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
          title="Сменить тему"
        >
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
        </button>
      </div>
    </header>
  )
}
