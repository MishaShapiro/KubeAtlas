import type { CodeLang } from '../../content/types'
import { tokenizeLine } from './highlight'

/** Подсвеченные строки без обёртки — для команд, диагностики и инспектора. */
export function HighlightedLines({ lines, lang }: { lines: string[]; lang: CodeLang }) {
  return (
    <code>
      {lines.map((line, i) => (
        <span key={i} className="code-line">
          {tokenizeLine(line, lang).map((t, j) =>
            t.c ? (
              <span key={j} className={`tok-${t.c}`}>
                {t.t}
              </span>
            ) : (
              t.t
            ),
          )}
          {'\n'}
        </span>
      ))}
    </code>
  )
}
