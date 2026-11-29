import { useSyncExternalStore } from 'react'
import { readString, writeString } from './storage'

export type Theme = 'dark' | 'light'

const KEY = 'ka:theme'
const listeners = new Set<() => void>()

function current(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme
  const meta = document.querySelector('meta[name="theme-color"]')
  meta?.setAttribute('content', theme === 'dark' ? '#0a0f1c' : '#f6f8fc')
}

// Синхронизируем meta theme-color с сохранённой темой при загрузке модуля.
apply(readString(KEY) === 'light' ? 'light' : 'dark')

export function toggleTheme() {
  const next: Theme = current() === 'dark' ? 'light' : 'dark'
  apply(next)
  writeString(KEY, next)
  listeners.forEach((l) => l())
}

export function useTheme(): Theme {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    current,
  )
}
