import { memo, useState } from 'react'
import type { InterviewMark } from '../../app/progress'
import { INTERVIEW_CATEGORIES, type InterviewEntry } from '../../content/interview'
import { Rich } from '../../components/blocks/Rich'
import { Icon } from '../../components/ui/Icon'
import { Answer } from './Answer'
import { MarkButtons } from './MarkButtons'
import { LEVEL_TITLE } from './levels'

type Props = { entry: InterviewEntry; mark: InterviewMark | undefined }

/** Вопрос в режиме списка: ответ скрыт, пока пользователь сам не откроет его. */
export const QuestionCard = memo(function QuestionCard({ entry, mark }: Props) {
  const [open, setOpen] = useState(false)
  const answerId = `iv-a-${entry.id}`

  return (
    <article className={`iv-card card${mark ? ` is-${mark}` : ''}`}>
      <div className="iv-card-top">
        <span className={`badge iv-level iv-level-${entry.level}`}>{LEVEL_TITLE[entry.level]}</span>
        <span className="badge">{INTERVIEW_CATEGORIES[entry.cat]}</span>
        {mark ? (
          <span className={`iv-status iv-status-${mark}`}>{mark === 'known' ? 'Знаю' : 'Повторить'}</span>
        ) : null}
      </div>
      <h3 className="iv-q">
        <Rich text={entry.q} />
      </h3>
      <div className="iv-card-actions">
        <button
          type="button"
          className={`btn btn-sm${open ? '' : ' btn-primary'}`}
          aria-expanded={open}
          aria-controls={open ? answerId : undefined}
          onClick={() => setOpen((o) => !o)}
        >
          <Icon name="eye" size={14} />
          {open ? 'Скрыть ответ' : 'Показать ответ'}
        </button>
        <MarkButtons id={entry.id} mark={mark} />
      </div>
      {open ? <Answer question={entry} id={answerId} /> : null}
    </article>
  )
})
