import {
  assertNanoContext,
  nanoElementSchema,
  type NanoContext,
  type NanoInstance,
} from '@skillsprint/contracts'
import { StrictMode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'

export const contractVersion = 1 as const

export function mount(
  element: HTMLElement,
  context: NanoContext,
): NanoInstance {
  nanoElementSchema.parse(element)
  assertNanoContext(context)

  const scope = element.ownerDocument.createElement('div')
  scope.dataset.skillsprintTrainer = ''
  element.append(scope)

  let root: Root | undefined
  function unmount() {
    const mountedRoot = root
    root = undefined
    try {
      mountedRoot?.unmount()
    } finally {
      scope.remove()
    }
  }

  try {
    const mountedRoot = createRoot(scope)
    root = mountedRoot
    // Commit the initial render before the host treats the module as ready.
    flushSync(() => {
      mountedRoot.render(
        <StrictMode>
          <p>SkillSprint Trainer</p>
        </StrictMode>,
      )
    })
  } catch (error) {
    unmount()
    throw error
  }

  return { unmount }
}
