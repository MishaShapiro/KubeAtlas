import { SimProvider } from './SimContext'
import { SimStage } from './SimStage'
import { SimSequence } from './SimSequence'
import { SimControls } from './SimControls'
import { SimSteps } from './SimSteps'
import { SimInspector } from './SimInspector'

/**
 * Compound-компонент (architecture-compound-components):
 * <Simulator.Provider flow> <Simulator.Controls/> <Simulator.Stage/> … </Simulator.Provider>
 */
export const Simulator = {
  Provider: SimProvider,
  Stage: SimStage,
  Sequence: SimSequence,
  Controls: SimControls,
  Steps: SimSteps,
  Inspector: SimInspector,
}
