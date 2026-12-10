import { progressActions, type InterviewMark } from '../../app/progress'
import { Icon } from '../../components/ui/Icon'

type Props = {
  id: string
  mark: InterviewMark | undefined
  /** Вызывается после выставления оценки (карточки переходят к следующему вопросу). */
  onMarked?: (mark: InterviewMark) => void
}

/** Самооценка по вопросу. Повторный клик по выбранной оценке снимает её. */
export function MarkButtons({ id, mark, onMarked }: Props) {
  const set = (m: InterviewMark) => {
    progressActions.markQuestion(id, m)
    onMarked?.(m)
  }
  return (
    <div className="iv-marks" role="group" aria-label="Самооценка">
      <button
        type="button"
        className="btn btn-sm iv-mark iv-mark-known"
        aria-pressed={mark === 'known'}
        onClick={() => set('known')}
      >
        <Icon name="check" size={14} />
        Знаю
      </button>
      <button
        type="button"
        className="btn btn-sm iv-mark iv-mark-review"
        aria-pressed={mark === 'review'}
        onClick={() => set('review')}
      >
        <Icon name="replay" size={14} />
        Повторить
      </button>
    </div>
  )
}
