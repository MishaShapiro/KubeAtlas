import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import './styles/tokens.css'
import './styles/base.css'
import './styles/view-transitions.css'
import './styles/layout.css'
import './styles/content.css'
import './styles/pages.css'
import './styles/map.css'
import './styles/simulator.css'
import './styles/interview.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if (import.meta.env.DEV) {
  void import('./content/validate').then(async ({ validateContent }) => {
    const errors = await validateContent()
    if (errors.length) console.warn(`[content] проблемы ссылок:\n${errors.join('\n')}`)
  })
}
