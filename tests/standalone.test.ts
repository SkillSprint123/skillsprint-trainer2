import { expect, test } from '@jest/globals'
import { act } from 'react'

test('mounts Trainer from the standalone entry', async () => {
  document.body.innerHTML = '<div id="root"></div>'

  await act(async () => {
    await import('../src/main')
  })

  expect(
    document.querySelector('#root > [data-skillsprint-trainer]')?.textContent,
  ).toBe('SkillSprint Trainer')
})
