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
import { readTrainerEntry } from './model/trainerEntry'

export const contractVersion = 1 as const

let instanceCount = 0
let standaloneInstance: NanoInstance | undefined

function mountStandalone(
  element: HTMLElement,
  navigate: NanoContext['navigate'],
): NanoInstance {
  return mountTrainer(element, {
    basePath: element.ownerDocument.location.pathname,
    apiBaseUrl: '/api',
    user: null,
    navigate,
  })
}

// Fire.app reads the app component from the default export's default property.
export default { default: mountStandalone }

type FireAppMount = [
  app: typeof mountStandalone,
  element: HTMLElement,
  navigation: { push: NanoContext['navigate'] },
]

export function mount(...args: FireAppMount): void
export function mount(element: HTMLElement, context: NanoContext): NanoInstance
export function mount(...args: [HTMLElement, NanoContext] | FireAppMount) {
  if (args.length === 2) return mountTrainer(...args)

  const [app, element, { push }] = args
  unmount()
  standaloneInstance = app(element, push)
}

export function unmount() {
  const instance = standaloneInstance
  standaloneInstance = undefined
  return instance?.unmount()
}

function mountTrainer(
  element: HTMLElement,
  context: NanoContext,
): NanoInstance {
  nanoElementSchema.parse(element)
  assertNanoContext(context)
  const view = element.ownerDocument.defaultView
  const mountedPath = view?.location.pathname
  const entry = readTrainerEntry(view?.location.search ?? '')

  function clearLinkedSession() {
    if (!view || entry.sessionId === undefined) return
    const url = new URL(view.location.href)
    if (
      url.pathname !== mountedPath ||
      url.searchParams.get('session') !== String(entry.sessionId)
    )
      return
    url.searchParams.delete('session')
    view.history.replaceState(view.history.state, '', url)
  }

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
            <TrainerScreen
              apiBaseUrl={context.apiBaseUrl}
              entry={entry}
              clearLinkedSession={clearLinkedSession}
            />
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
