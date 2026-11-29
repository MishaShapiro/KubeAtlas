import { memo, useState } from 'react'
import type { CodeExplain, CodeLang } from '../../content/types'
import { tokenizeLine } from './highlight'
import { CopyButton } from './CopyButton'

const LANG_LABEL: Record<CodeLang, string> = {
  yaml: 'YAML',
  bash: 'Bash',
  dockerfile: 'Dockerfile',
  json: 'JSON',
  text: 'Text',
  hcl: 'HCL',
  promql: 'PromQL',
}

type Props = {
  code: string
  lang: CodeLang
  title?: string
  explain?: CodeExplain[]
}

/** Блок кода с подсветкой, копированием и интерактивным разбором: наведение на пояснение подсвечивает строки. */
export const CodeBlock = memo(function CodeBlock({ code, lang, title, explain }: Props) {
  const [lit, setLit] = useState<string | null>(null)
  const lines = code.replace(/\n$/, '').split('\n')
  const hasExplain = explain && explain.length > 0

  return (
    <figure className={`code${hasExplain ? ' code-with-explain' : ''}`}>
      <figcaption className="code-head">
        <span className="code-lang">{LANG_LABEL[lang]}</span>
        {title ? <span className="code-title">{title}</span> : null}
        <CopyButton text={code} />
      </figcaption>
      <div className="code-body">
        <pre className="code-pre" translate="no">
          <code>
            {lines.map((line, i) => {
              const isLit = lit !== null && line.includes(lit)
              return (
                <span key={i} className={`code-line${isLit ? ' is-lit' : ''}`}>
                  {tokenizeLine(line, lang).map((tok, j) =>
                    tok.c ? (
                      <span key={j} className={`tok-${tok.c}`}>
                        {tok.t}
                      </span>
                    ) : (
                      tok.t
                    ),
                  )}
                  {'\n'}
                </span>
              )
            })}
          </code>
        </pre>
      </div>
      {hasExplain ? (
        <ul className="code-explain" aria-label="Разбор параметров">
          {explain.map((e) => (
            <li
              key={e.key}
              className={lit === e.key ? 'is-lit' : undefined}
              onMouseEnter={() => setLit(e.key)}
              onMouseLeave={() => setLit(null)}
            >
              <button
                type="button"
                className="code-explain-key"
                onFocus={() => setLit(e.key)}
                onBlur={() => setLit(null)}
                aria-label={`Подсветить ${e.key} в коде`}
              >
                <code translate="no">{e.key}</code>
              </button>
              <span>{e.text}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </figure>
  )
})
