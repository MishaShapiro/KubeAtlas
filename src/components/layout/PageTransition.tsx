import { ViewTransition, type ReactNode } from 'react'

/**
 * Единая точка настройки анимации страниц (references/implementation.md, шаг 4).
 * nav-forward / nav-back — направленный слайд, nav-lateral — кроссфейд.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition
      enter={{ 'nav-forward': 'nav-forward', 'nav-back': 'nav-back', 'nav-lateral': 'fade-in', default: 'none' }}
      exit={{ 'nav-forward': 'nav-forward', 'nav-back': 'nav-back', 'nav-lateral': 'fade-out', default: 'none' }}
      default="none"
    >
      {children}
    </ViewTransition>
  )
}
