import { afterEach, beforeEach, expect, jest, test } from '@jest/globals'
import { act } from 'react'
import { createTrainerApi, TrainerHttpError } from '../src/api/trainerApi'
import type { AnswerResult, Practice } from '../src/api/types'
import { mount } from '../src/index'

jest.mock('../src/api/trainerApi', () => ({
  ...jest.requireActual<typeof import('../src/api/trainerApi')>(
    '../src/api/trainerApi',
  ),
  createTrainerApi: jest.fn(),
}))

const createApi = jest.mocked(createTrainerApi)
type Client = ReturnType<typeof createTrainerApi>
const startPractice = jest.fn<Client['startPractice']>()
const checkAnswer = jest.fn<Client['checkAnswer']>()
const practice: Practice = {
  id: 21,
  questions: [
    {
      id: 1,
      topic: 'JavaScript',
      text: 'Вопрос с сервера',
      options: [11, 12, 13, 14, 15].map((id) => ({
        id,
        text: `Вариант ${id}`,
      })),
    },
  ],
}

const cleanups: (() => void)[] = []

beforeEach(() => {
  startPractice.mockReset()
  checkAnswer.mockReset()
  createApi.mockReset().mockReturnValue({ startPractice, checkAnswer })
})

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup()
})

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((success, failure) => {
    resolve = success
    reject = failure
  })
  return { promise, resolve, reject }
}

async function open(apiBaseUrl = '/api/go') {
  const host = document.createElement('div')
  document.body.append(host)
  const instance = await act(() =>
    mount(host, {
      apiBaseUrl,
      basePath: '/skillsprint/trainer',
      user: null,
      navigate() {},
    }),
  )
  const close = () => {
    act(() => {
      instance.unmount()
    })
    host.remove()
  }
  cleanups.push(close)
  const radio = (id: number) =>
    host.querySelector<HTMLInputElement>(`input[value="${id}"]`)!
  const button = (name: string) => {
    const element = Array.from(host.querySelectorAll('button')).find(
      (element) => element.textContent?.trim() === name,
    )
    if (!element) throw new Error(`Missing button ${name}`)
    return element
  }
  return { host, close, radio, button }
}

test('loads once, retries the same answer and displays the actual server score and count', async () => {
  const loading = deferred<Practice | null>()
  const firstCheck = deferred<AnswerResult>()
  startPractice
    .mockReturnValueOnce(loading.promise)
    .mockResolvedValueOnce({ ...practice, id: 22 })
  checkAnswer
    .mockReturnValueOnce(firstCheck.promise)
    .mockResolvedValueOnce({ isCorrect: false })
  const { host, radio, button } = await open(
    'https://shell.example.test/api/go/',
  )

  expect(createApi).toHaveBeenCalledWith({
    apiBaseUrl: 'https://shell.example.test/api/go',
  })
  expect(startPractice).toHaveBeenCalledTimes(1)
  expect(host.textContent).toContain('Загружаем вопросы и варианты ответов')
  await act(async () => loading.resolve(practice))
  expect(host.textContent).toContain('Вопрос 1 из 1')
  expect(host.querySelectorAll('input[type="radio"]')).toHaveLength(5)
  expect(radio(15).closest('label')?.textContent).toContain('E')

  act(() => radio(12).click())
  const check = button('Проверить ответ')
  await act(async () => {
    check.click()
    check.click()
  })
  expect(checkAnswer).toHaveBeenCalledTimes(1)
  expect(button('Проверяем…').disabled).toBe(true)
  expect(radio(11).matches(':disabled')).toBe(true)

  await act(async () => firstCheck.reject(new TypeError('Network failure')))
  expect(host.querySelector('[role="alert"]')?.textContent).toContain(
    'Не удалось проверить ответ',
  )
  expect(radio(12).checked).toBe(true)
  expect(radio(11).matches(':disabled')).toBe(true)
  await act(async () => button('Повторить проверку').click())
  expect(checkAnswer.mock.calls.map(([answer]) => answer)).toEqual([
    { sessionId: 21, questionId: 1, optionId: 12 },
    { sessionId: 21, questionId: 1, optionId: 12 },
  ])
  expect(host.textContent).toContain('Неверно')
  act(() => button('Завершить').click())
  expect(host.textContent).toContain('Правильных ответов: 0 из 1')
  await act(async () => button('Начать заново').click())
  expect(startPractice).toHaveBeenCalledTimes(2)
  expect(radio(12).checked).toBe(false)
})

test.each([
  ['нет вопросов', null, 'Пока нет вопросов'],
  ['истёк вход', new TrainerHttpError(401), 'Сессия входа истекла'],
  ['ошибка сервера', new TrainerHttpError(503), 'Не удалось загрузить вопросы'],
] as const)(
  'shows server state without demo fallback and retries loading when %s',
  async (_title, outcome, text) => {
    if (outcome) startPractice.mockRejectedValueOnce(outcome)
    else startPractice.mockResolvedValueOnce(null)
    startPractice.mockResolvedValueOnce(practice)

    const { host, button } = await open()
    expect(host.textContent).toContain(text)
    expect(host.querySelector('input[type="radio"]')).toBeNull()
    await act(async () => button('Повторить загрузку').click())
    expect(startPractice).toHaveBeenCalledTimes(2)
    expect(host.textContent).toContain('Вопрос с сервера')
  },
)

test('cancels the answer on restart and ignores a late result from the old session', async () => {
  const pending = deferred<AnswerResult>()
  startPractice.mockResolvedValueOnce(practice).mockResolvedValueOnce({
    ...practice,
    id: 22,
    questions: [{ ...practice.questions[0], text: 'Новый вопрос' }],
  })
  checkAnswer
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce({ isCorrect: true })
  const { host, radio, button } = await open()
  act(() => radio(12).click())
  await act(async () => button('Проверить ответ').click())
  const signal = checkAnswer.mock.calls[0][1]

  await act(async () => button('Начать заново').click())
  expect(signal.aborted).toBe(true)
  expect(host.textContent).toContain('Новый вопрос')
  expect(radio(12).checked).toBe(false)
  await act(async () => pending.resolve({ isCorrect: true }))
  expect(host.textContent).not.toContain('Верно!')

  act(() => radio(11).click())
  await act(async () => button('Проверить ответ').click())
  expect(checkAnswer.mock.calls[1][0]).toMatchObject({
    sessionId: 22,
    optionId: 11,
  })
  act(() => button('Завершить').click())
  expect(host.textContent).toContain('Правильных ответов: 1 из 1')
})

test('aborts pending session creation and answer verification when unmounted', async () => {
  const pendingStart = deferred<Practice | null>()
  const pendingCheck = deferred<AnswerResult>()
  startPractice
    .mockReturnValueOnce(pendingStart.promise)
    .mockResolvedValueOnce(practice)
  checkAnswer.mockReturnValueOnce(pendingCheck.promise)
  const first = await open()
  first.close()
  expect(startPractice.mock.calls[0][0].aborted).toBe(true)
  await act(async () => pendingStart.resolve(practice))
  expect(first.host.childElementCount).toBe(0)

  const second = await open()
  act(() => second.radio(12).click())
  await act(async () => second.button('Проверить ответ').click())
  second.close()
  expect(checkAnswer.mock.calls[0][1].aborted).toBe(true)
  await act(async () => pendingCheck.resolve({ isCorrect: false }))
  expect(second.host.childElementCount).toBe(0)
})

test('keeps shell demo mode for /api with a trailing slash', async () => {
  const { host } = await open('/api/')
  expect(host.textContent).toContain('Вопрос 1 из 3')
  expect(createApi).not.toHaveBeenCalled()
  expect(startPractice).not.toHaveBeenCalled()
})
