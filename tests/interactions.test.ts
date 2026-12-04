import { expect, test } from '@jest/globals'
import { act } from 'react'
import { mount } from '../src/index'

test('completes and restarts a training session through the DOM', async () => {
  const host = document.createElement('div')
  document.body.append(host)
  const instance = await act(() =>
    mount(host, {
      basePath: '/skillsprint/trainer',
      apiBaseUrl: '/api',
      user: null,
      navigate() {},
    }),
  )
  const radio = (id: number) =>
    host.querySelector<HTMLInputElement>(`input[value="${id}"]`)
  const progress = () =>
    host.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')
  const feedback = () => host.querySelector('[role="status"]')?.textContent
  const click = (node: HTMLElement | null) => {
    if (!node) throw new Error('Interaction target is missing')
    act(() => node.click())
  }
  const action = () => host.querySelector('button')

  try {
    expect(action()?.disabled).toBe(true)
    expect(progress()).toBe('1')
    click(radio(11))
    click(radio(12))
    expect(radio(11)?.checked).toBe(false)
    expect(radio(12)?.closest('label')?.dataset.tone).toBe('selected')
    click(action())
    expect(feedback()).toBe('Верно!')
    expect(radio(12)?.matches(':disabled')).toBe(true)
    expect(radio(12)?.closest('label')?.dataset.tone).toBe('correct')
    click(action())
    expect(progress()).toBe('2')
    expect(document.activeElement).toBe(host.querySelector('h2'))
    expect(action()?.disabled).toBe(true)
    click(radio(21))
    click(action())
    expect(feedback()).toBe('Неверно')
    expect(radio(21)?.closest('label')?.dataset.tone).toBe('incorrect')
    expect(radio(23)?.closest('label')?.dataset.tone).toBe('neutral')
    click(action())
    expect(progress()).toBe('3')
    click(radio(31))
    click(action())
    expect(feedback()).toBe('Верно!')
    expect(action()?.textContent?.trim()).toBe('Завершить')
    click(action())
    expect(host.querySelector('h2')?.textContent).toBe('Тренировка завершена')
    expect(host.textContent).toContain('Правильных ответов: 2 из 3')
    click(action())
    expect(progress()).toBe('1')
    expect(action()?.disabled).toBe(true)
    expect(host.querySelector('input:checked')).toBeNull()
  } finally {
    act(() => {
      instance.unmount()
    })
    host.remove()
  }
})
