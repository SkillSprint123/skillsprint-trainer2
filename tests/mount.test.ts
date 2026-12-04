import { expect, jest, test } from '@jest/globals'
import {
  assertNanoInstance,
  assertNanoModule,
  type NanoContext,
} from '@skillsprint/contracts'
import { act } from 'react'
import * as trainer from '../src/index'

const context: NanoContext = {
  basePath: '/skillsprint/trainer',
  apiBaseUrl: '/api/go',
  user: { id: '42', displayName: 'Demo' },
  navigate() {},
}

test('exports contract v1 and cleans up independent instances', async () => {
  assertNanoModule(trainer)
  const host = document.createElement('div')
  const sibling = document.createElement('span')
  host.append(sibling)

  const [first, second] = await act(() => [
    trainer.mount(host, context),
    trainer.mount(host, context),
  ])
  assertNanoInstance(first)
  assertNanoInstance(second)
  const [firstScope, secondScope] = host.querySelectorAll(
    '[data-skillsprint-trainer]',
  )
  const firstStyles = firstScope?.querySelector('[data-trainer-styles]')
  const secondStyles = secondScope?.querySelector('[data-trainer-styles]')
  expect(firstStyles?.querySelector('style')?.textContent).toContain(
    '@font-face',
  )
  expect(secondStyles?.querySelector('style')?.textContent).toContain(
    '@font-face',
  )
  const radio = firstScope?.querySelector<HTMLInputElement>(
    'input[type="radio"]',
  )
  act(() => radio?.click())
  expect(radio?.checked).toBe(true)
  expect(firstScope?.querySelector('button')?.disabled).toBe(false)
  expect(secondScope?.querySelector('button')?.disabled).toBe(true)

  act(() => {
    first.unmount()
    first.unmount()
  })
  expect(firstScope?.childElementCount).toBe(0)
  expect(firstStyles?.childElementCount).toBe(0)
  expect(Array.from(host.children)).toEqual([sibling, secondScope])
  expect(secondStyles?.querySelector('style')).not.toBeNull()
  expect(secondScope?.querySelectorAll('input[type="radio"]')).toHaveLength(4)

  act(() => {
    second.unmount()
  })
  expect(Array.from(host.children)).toEqual([sibling])
  expect(secondStyles?.childElementCount).toBe(0)
})

test('rejects invalid context before changing the DOM', () => {
  const host = document.createElement('div')
  expect(() => Reflect.apply(trainer.mount, undefined, [host, {}])).toThrow(
    'Invalid nanofrontend context',
  )
  expect(host.childElementCount).toBe(0)
})

test('unmounts React and removes its scope if the first render fails', () => {
  const host = document.createElement('div')
  const client =
    jest.requireActual<typeof import('react-dom/client')>('react-dom/client')
  const unmount = jest.fn()
  const failure = new Error('Render failed')
  const createRoot = jest.spyOn(client, 'createRoot').mockReturnValueOnce({
    render() {
      throw failure
    },
    unmount,
  })
  try {
    expect(() => trainer.mount(host, context)).toThrow(failure)
    expect(unmount).toHaveBeenCalledTimes(1)
    expect(host.childElementCount).toBe(0)
  } finally {
    createRoot.mockRestore()
  }
})
