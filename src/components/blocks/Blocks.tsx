import { Rich } from './Rich'
import type { Block } from '../../content/types'
import { CodeBlock } from '../code/CodeBlock'
import { Diagram } from '../../features/diagrams/Diagram'
import { Icon, type IconName } from '../ui/Icon'

const CALLOUT_ICON: Record<'info' | 'warn' | 'tip' | 'danger', IconName> = {
  info: 'spark',
  warn: 'alert',
  tip: 'target',
  danger: 'alert',
}

const CALLOUT_TITLE = { info: 'Важно', warn: 'Осторожно', tip: 'Практика', danger: 'Опасно' } as const

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case 'p':
      return (
        <p className="b-p">
          <Rich text={block.text} />
        </p>
      )
    case 'list': {
      const items = block.items.map((it, i) => (
        <li key={i}>
          <Rich text={it} />
        </li>
      ))
      return block.ordered ? <ol className="b-list">{items}</ol> : <ul className="b-list">{items}</ul>
    }
    case 'callout':
      return (
        <aside className={`b-callout tone-${block.tone}`}>
          <Icon name={CALLOUT_ICON[block.tone]} size={18} />
          <div>
            <strong>{block.title ?? CALLOUT_TITLE[block.tone]}</strong>
            <p>
              <Rich text={block.text} />
            </p>
          </div>
        </aside>
      )
    case 'code':
      return <CodeBlock code={block.code} lang={block.lang} title={block.title} explain={block.explain} />
    case 'table':
      return (
        <div className="b-table-wrap">
          <table className="b-table">
            <thead>
              <tr>
                {block.head.map((h) => (
                  <th key={h} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((c, j) => (
                    <td key={j}>
                      <Rich text={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    case 'steps':
      return (
        <ol className="b-steps">
          {block.items.map((s, i) => (
            <li key={i}>
              <span className="b-step-num num" aria-hidden="true">
                {i + 1}
              </span>
              <div>
                <strong>
                  <Rich text={s.title} />
                </strong>
                <p>
                  <Rich text={s.text} />
                </p>
              </div>
            </li>
          ))}
        </ol>
      )
    case 'diagram':
      return <Diagram id={block.id} caption={block.caption} />
    case 'compare':
      return (
        <div className="b-compare">
          {block.items.map((it) => (
            <div className="b-compare-item" key={it.title}>
              <strong translate="no">{it.title}</strong>
              {it.subtitle ? <span className="muted">{it.subtitle}</span> : null}
              <ul>
                {it.points.map((p, i) => (
                  <li key={i}>
                    <Rich text={p} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )
  }
}

export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="blocks">
      {blocks.map((b, i) => (
        <BlockView key={i} block={b} />
      ))}
    </div>
  )
}
