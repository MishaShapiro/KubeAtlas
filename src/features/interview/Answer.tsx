import { Link } from '../../app/router'
import { TOPIC_BY_ID } from '../../content/meta'
import { preloadTopic } from '../../content/loadTopics'
import type { InterviewQuestion } from '../../content/types'
import { Rich } from '../../components/blocks/Rich'
import { CodeBlock } from '../../components/code/CodeBlock'

type Part = { kind: 'p'; text: string } | { kind: 'list'; items: string[] }

/** Абзацы ответа: подряд идущие строки с `- ` собираются в один список. */
function toParts(lines: string[]): Part[] {
  const parts: Part[] = []
  for (const line of lines) {
    if (line.startsWith('- ')) {
      const last = parts.at(-1)
      if (last?.kind === 'list') last.items.push(line.slice(2))
      else parts.push({ kind: 'list', items: [line.slice(2)] })
    } else {
      parts.push({ kind: 'p', text: line })
    }
  }
  return parts
}

export function Answer({ question, id }: { question: InterviewQuestion; id?: string }) {
  const topic = question.topic ? TOPIC_BY_ID.get(question.topic) : undefined
  return (
    <div className="iv-answer" id={id}>
      {toParts(question.a).map((p, i) =>
        p.kind === 'p' ? (
          <p key={i} className="b-p">
            <Rich text={p.text} />
          </p>
        ) : (
          <ul key={i} className="b-list">
            {p.items.map((it, j) => (
              <li key={j}>
                <Rich text={it} />
              </li>
            ))}
          </ul>
        ),
      )}
      {question.code ? <CodeBlock code={question.code.code} lang={question.code.lang} /> : null}
      {topic ? (
        <Link to={`/topic/${topic.id}`} className="iv-topic" onMouseEnter={() => preloadTopic(topic.id)}>
          Подробнее в теме «<span translate="no">{topic.title}</span>» →
        </Link>
      ) : null}
    </div>
  )
}
