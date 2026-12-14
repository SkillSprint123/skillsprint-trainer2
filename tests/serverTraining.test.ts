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
const loadPractice = jest.fn<Client['loadPractice']>()
const startPractice = jest.fn<Client['startPractice']>()
const checkAnswer = jest.fn<Client['checkAnswer']>()
const startGeneratedPractice = jest.fn<Client['startGeneratedPractice']>()
const checkGeneratedAnswer = jest.fn<Client['checkGeneratedAnswer']>()
const saveTopic = jest.fn<Client['saveTopic']>()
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
  loadPractice.mockReset()
  startPractice.mockReset()
  checkAnswer.mockReset()
  startGeneratedPractice.mockReset()
  checkGeneratedAnswer.mockReset()
  saveTopic.mockReset()
  createApi.mockReset().mockReturnValue({
    loadPractice,
    startPractice,
    checkAnswer,
    startGeneratedPractice,
    checkGeneratedAnswer,
    saveTopic,
  })
})

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup()
  window.history.replaceState(null, '', '/')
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

async function openBank(apiBaseUrl?: string) {
  const mounted = await open(apiBaseUrl)
  await act(async () => mounted.button('Готовые вопросы по JavaScript').click())
  return mounted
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
  const { host, radio, button } = await openBank(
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

    const { host, button } = await openBank()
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
  const { host, radio, button } = await openBank()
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
  const first = await openBank()
  first.close()
  expect(startPractice.mock.calls[0][0].aborted).toBe(true)
  await act(async () => pendingStart.resolve(practice))
  expect(first.host.childElementCount).toBe(0)

  const second = await openBank()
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

test('prefills a saved topic when the plan has no current level yet', async () => {
  const topic = 'Go + HTTP & контекст'
  window.history.replaceState(
    null,
    '',
    `/skillsprint/trainer?${new URLSearchParams({ topic })}`,
  )
  const { host } = await open()
  expect(
    host.querySelector<HTMLInputElement>('input[type="text"]')?.value,
  ).toBe(topic)
  expect(host.querySelector('select')?.value).toBe('junior')
  expect(loadPractice).not.toHaveBeenCalled()
  expect(startGeneratedPractice).not.toHaveBeenCalled()
})

test('opens the plan session without generating twice and keeps the topic and level in settings', async () => {
  const topic = 'Go + HTTP & контекст'
  const search = new URLSearchParams({
    topic,
    difficulty: 'middle',
    session: '21',
  })
  window.history.replaceState(null, '', `/skillsprint/trainer?${search}`)
  const question = {
    ...practice.questions[0],
    topic,
    difficulty: 'middle' as const,
    multiple: true as const,
  }
  loadPractice.mockResolvedValue({
    id: 21,
    questions: [
      question,
      { ...question, id: 2, text: 'Вопрос по сохранённой теме' },
    ],
    progress: { nextIndex: 1, correctCount: 1 },
  })
  const { host, button } = await open()
  expect(loadPractice).toHaveBeenCalledTimes(1)
  expect(loadPractice).toHaveBeenCalledWith(21, expect.any(AbortSignal))
  expect(startGeneratedPractice).not.toHaveBeenCalled()
  expect(host.textContent).toContain('Вопрос 2 из 2')
  expect(host.textContent).toContain('Вопрос по сохранённой теме')

  await act(async () => button('К настройкам тренировки').click())
  expect(
    host.querySelector<HTMLInputElement>('input[type="text"]')?.value,
  ).toBe(topic)
  expect(host.querySelector('select')?.value).toBe('middle')
  expect(new URLSearchParams(window.location.search).has('session')).toBe(false)
})

test('shows the saved score for a linked session that is already complete', async () => {
  window.history.replaceState(null, '', '/skillsprint/trainer?session=21')
  loadPractice.mockResolvedValue({
    ...practice,
    progress: { nextIndex: null, correctCount: 1 },
  })
  const { host } = await open()
  expect(host.textContent).toContain('Правильных ответов: 1 из 1')
  expect(startGeneratedPractice).not.toHaveBeenCalled()
})

test('generates for the chosen topic and level and explains missed and extra choices', async () => {
  startGeneratedPractice.mockResolvedValue({
    id: 21,
    questions: [
      {
        ...practice.questions[0],
        multiple: true,
        topic: 'Go',
        difficulty: 'middle',
        options: practice.questions[0].options.slice(0, 4),
      },
    ],
  })
  checkGeneratedAnswer.mockResolvedValue({
    isCorrect: false,
    explanation: 'Учитывай набор методов значения и указателя.',
    topic: 'Интерфейсы в Go',
    sources: [
      {
        title: 'Interfaces',
        publisher: 'Go',
        url: 'https://go.dev/doc/effective_go#interfaces',
      },
    ],
    options: [
      {
        id: 11,
        selected: true,
        isCorrect: true,
        explanation: 'Верный пример.',
      },
      {
        id: 12,
        selected: false,
        isCorrect: true,
        explanation: 'Этот тип тоже реализует интерфейс.',
      },
      {
        id: 13,
        selected: true,
        isCorrect: false,
        explanation:
          'Метод с получателем-указателем отсутствует в наборе методов значения.',
      },
      {
        id: 14,
        selected: false,
        isCorrect: false,
        explanation: 'Не хватает метода.',
      },
    ],
  })
  saveTopic
    .mockRejectedValueOnce(new TypeError('Network failure'))
    .mockResolvedValueOnce(45)
  const { host, button, radio: option } = await open()
  const topic = host.querySelector('input[type="text"]')!
  const level = host.querySelector('select')!
  act(() => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value',
    )?.set?.call(topic, 'Go')
    topic.dispatchEvent(new Event('input', { bubbles: true }))
    level.value = 'middle'
    level.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await act(async () => button('Сгенерировать вопросы').click())
  expect(startGeneratedPractice).toHaveBeenCalledWith(
    { topic: 'Go', difficulty: 'middle' },
    expect.any(AbortSignal),
  )
  expect(startPractice).not.toHaveBeenCalled()
  expect(host.querySelectorAll('input[type="checkbox"]')).toHaveLength(4)
  expect(host.textContent).toContain('Go · Middle')

  act(() => {
    option(11).click()
    option(12).click()
    option(12).click()
    option(13).click()
  })
  expect(option(11).checked && option(13).checked).toBe(true)
  expect(option(12).checked).toBe(false)
  expect(host.textContent).not.toContain('Пропущено')
  await act(async () => button('Проверить ответ').click())
  expect(checkGeneratedAnswer).toHaveBeenCalledWith(
    { sessionId: 21, questionId: 1, optionIds: [11, 13] },
    [11, 12, 13, 14],
    expect.any(AbortSignal),
  )
  expect(option(12).closest('label')?.textContent).toContain('Пропущено')
  expect(option(12).closest('label')?.textContent).toContain(
    'Этот тип тоже реализует интерфейс.',
  )
  expect(option(13).closest('label')?.textContent).toContain('Лишний выбор')
  expect(document.activeElement?.textContent).toContain('Есть ошибки в выборе')
  expect(host.querySelector('a')?.href).toBe(
    'https://go.dev/doc/effective_go#interfaces',
  )
  expect(host.textContent).toContain('Интерфейсы в Go')
  await act(async () => button('Добавить в план').click())
  expect(host.querySelector('[role="alert"]')?.textContent).toContain(
    'Не удалось сохранить тему',
  )
  await act(async () => button('Добавить в план').click())
  expect(
    saveTopic.mock.calls.map(([sessionId, questionId]) => [
      sessionId,
      questionId,
    ]),
  ).toEqual([
    [21, 1],
    [21, 1],
  ])
  expect(button('Добавлено в план').getAttribute('aria-disabled')).toBe('true')
})
