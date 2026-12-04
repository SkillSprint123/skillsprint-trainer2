import {
  assertNanoContext,
  nanoElementSchema,
  type NanoContext,
  type NanoInstance,
} from '@skillsprint/contracts'
import { StrictMode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { StyleScope } from './styles/StyleScope'
import { TrainerScreen } from './ui/TrainerScreen/TrainerScreen'

export const contractVersion = 1 as const

let instanceCount = 0

export function mount(
  element: HTMLElement,
  context: NanoContext,
): NanoInstance {
  nanoElementSchema.parse(element)
  assertNanoContext(context)

  const scope = element.ownerDocument.createElement('div')
  scope.dataset.skillsprintTrainer = ''
  const styleTarget = element.ownerDocument.createElement('div')
  styleTarget.hidden = true
  styleTarget.dataset.trainerStyles = ''
  const reactHost = element.ownerDocument.createElement('div')
  scope.append(styleTarget, reactHost)
  element.append(scope)

  let root: Root | undefined
  function unmount() {
    const mountedRoot = root
    root = undefined
    try {
      mountedRoot?.unmount()
    } finally {
      styleTarget.replaceChildren()
      scope.replaceChildren()
      scope.remove()
    }
  }

  try {
    const mountedRoot = createRoot(reactHost, {
      identifierPrefix: `skillsprint-trainer-${++instanceCount}-`,
    })
    root = mountedRoot
    // Commit the initial render before the host treats the module as ready.
    flushSync(() => {
      mountedRoot.render(
        <StrictMode>
          <StyleScope target={styleTarget}>
            <TrainerScreen apiBaseUrl={context.apiBaseUrl} />
          </StyleScope>
        </StrictMode>,
      )
    })
  } catch (error) {
    unmount()
    throw error
  }

  return { unmount }
}
