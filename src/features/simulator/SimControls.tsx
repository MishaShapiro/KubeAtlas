import { Icon } from '../../components/ui/Icon'
import { SPEEDS, useSim, type Speed } from './SimContext'

export function SimControls() {
  const { state, actions, meta } = useSim()
  const pct = (state.step + 1) / meta.total
  return (
    <div className="sim-controls" role="toolbar" aria-label="Управление симуляцией">
      <div className="sim-buttons">
        <button className="btn btn-icon" onClick={() => actions.goTo(0)} disabled={state.step === 0} aria-label="К первому шагу (Home)">
          <Icon name="first" />
        </button>
        <button className="btn btn-icon" onClick={actions.prev} disabled={state.step === 0} aria-label="Предыдущий шаг (←)">
          <Icon name="prev" />
        </button>
        <button className="btn btn-primary sim-play" onClick={actions.toggle} aria-label={state.playing ? 'Пауза (Space)' : 'Воспроизвести (Space)'}>
          <Icon name={state.playing ? 'pause' : 'play'} size={16} />
          {state.playing ? 'Пауза' : state.finished ? 'Сначала' : 'Play'}
        </button>
        <button className="btn btn-icon" onClick={actions.next} disabled={state.finished} aria-label="Следующий шаг (→)">
          <Icon name="next" />
        </button>
        <button className="btn btn-icon" onClick={actions.replay} aria-label="Проиграть заново (R)">
          <Icon name="replay" />
        </button>
      </div>

      <div className="sim-progress">
        <span className="num">
          Шаг <b>{state.step + 1}</b> из {meta.total}
        </span>
        <div className="progress" aria-hidden="true">
          <span style={{ transform: `scaleX(${pct})` }} />
        </div>
      </div>

      <label className="sim-speed">
        <span>Скорость</span>
        <select value={state.speed} onChange={(e) => actions.setSpeed(Number(e.target.value) as Speed)} name="speed">
          {SPEEDS.map((s) => (
            <option key={s} value={s}>
              {s}×
            </option>
          ))}
        </select>
      </label>

      <div className="seg" role="group" aria-label="Вид (V)">
        <button className="seg-btn" aria-pressed={state.view === 'stage'} onClick={() => actions.setView('stage')}>
          <Icon name="map" size={15} /> Схема
        </button>
        <button className="seg-btn" aria-pressed={state.view === 'sequence'} onClick={() => actions.setView('sequence')}>
          <Icon name="sequence" size={15} /> Sequence
        </button>
      </div>
    </div>
  )
}
