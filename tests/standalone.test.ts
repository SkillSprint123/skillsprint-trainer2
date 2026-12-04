import { expect, test } from '@jest/globals'
import { act } from 'react'

test('mounts Trainer from the standalone entry', async () => {
  document.body.innerHTML = '<div id="root"></div>'

  await act(async () => {
    await import('../src/main')
  })

  const trainer = document.querySelector('#root > [data-skillsprint-trainer]')
  expect(trainer?.querySelector('h2')?.textContent).toBe(
    'Что сохраняет функция, образующая замыкание?',
  )
  expect(trainer?.querySelectorAll('input[type="radio"]')).toHaveLength(4)
  expect(trainer?.querySelector('button')?.disabled).toBe(true)
})
