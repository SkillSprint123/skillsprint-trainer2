import { expect, test } from '@jest/globals'
import { act } from 'react'

test('renders the Trainer heading in the standalone root', async () => {
  document.body.innerHTML = '<div id="root"></div>'

  await act(async () => {
    await import('../src/main')
  })

  expect(document.querySelector('#root h1')?.textContent).toBe(
    'SkillSprint Trainer',
  )
})
