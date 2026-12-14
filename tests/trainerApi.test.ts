/** @jest-environment node */
import { afterEach, expect, jest, test } from '@jest/globals'
import {
  createTrainerApi,
  InvalidTrainerResponseError,
  TrainerHttpError,
} from '../src/api/trainerApi'

const api = createTrainerApi({ apiBaseUrl: '/api/go/' })

afterEach(() => {
  jest.restoreAllMocks()
})

function practiceQuestion(id: number, position: number) {
  return {
    id,
    topic: 'JavaScript',
    text: `Question ${id}`,
    position,
    options: [
      { id: id * 10 + 2, position: 2, question_id: id, text: 'Option B' },
      { id: id * 10 + 1, position: 1, question_id: id, text: 'Option A' },
    ],
  }
}

test('starts a JavaScript practice with cookie auth and returns ordered questions with options', async () => {
  const fetch = jest.spyOn(globalThis, 'fetch').mockResolvedValue(
    Response.json(
      {
        id: 21,
        status: 'active',
        total_questions: 3,
        questions: [
          practiceQuestion(7, 3),
          practiceQuestion(5, 1),
          practiceQuestion(9, 2),
        ],
      },
      { status: 201 },
    ),
  )
  const { signal } = new AbortController()

  const practice = await api.startPractice(signal)

  expect(fetch).toHaveBeenCalledTimes(1)
  expect(fetch).toHaveBeenCalledWith('/api/go/practice-sessions', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-SkillSprint-Request': '1',
    },
    body: JSON.stringify({ topic: 'JavaScript', count: 3 }),
    signal,
  })
  expect(practice?.id).toBe(21)
  expect(practice?.questions.map(({ id }) => id)).toEqual([5, 9, 7])
  expect(practice?.questions[0]).toEqual({
    id: 5,
    topic: 'JavaScript',
    text: 'Question 5',
    options: [
      { id: 51, text: 'Option A' },
      { id: 52, text: 'Option B' },
    ],
  })
})

test('accepts a smaller set when the server has fewer than three questions', async () => {
  jest.spyOn(globalThis, 'fetch').mockResolvedValue(
    Response.json(
      {
        id: 21,
        status: 'active',
        total_questions: 1,
        questions: [practiceQuestion(5, 1)],
      },
      { status: 201 },
    ),
  )

  const { signal } = new AbortController()
  await expect(api.startPractice(signal)).resolves.toMatchObject({
    id: 21,
    questions: [{ id: 5 }],
  })
})

test('reads an existing session for a launch from the plan', async () => {
  const fetch = jest.spyOn(globalThis, 'fetch').mockResolvedValue(
    Response.json({
      id: 21,
      status: 'active',
      total_questions: 2,
      answered_questions: 1,
      correct_answers: 1,
      current_position: 2,
      questions: [practiceQuestion(5, 1), practiceQuestion(6, 2)],
    }),
  )
  const { signal } = new AbortController()
  const saved = await api.loadPractice(21, signal)
  expect(saved.progress).toEqual({ nextIndex: 1, correctCount: 1 })
  expect(fetch).toHaveBeenCalledWith('/api/go/practice-sessions/21', {
    cache: 'no-store',
    credentials: 'include',
    signal,
  })
})

test('checks one answer using the provided session, question and option IDs', async () => {
  const fetch = jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(Response.json({ is_correct: false }))
  const { signal } = new AbortController()
  const client = createTrainerApi({
    apiBaseUrl: 'https://shell.example.test/api/go',
  })
  await expect(
    client.checkAnswer({ sessionId: 21, questionId: 5, optionId: 52 }, signal),
  ).resolves.toEqual({ isCorrect: false })
  expect(fetch).toHaveBeenCalledWith(
    'https://shell.example.test/api/go/questions/5/check',
    {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-SkillSprint-Request': '1',
      },
      body: JSON.stringify({ option_id: 52, session_id: 21 }),
      signal,
    },
  )
})

test('sends generation settings and decodes feedback for a set of checked options', async () => {
  const topic = 'Интерфейсы Go'
  const ids = [51, 52, 53, 54]
  const questions = [5, 6, 7].map((id, index) => ({
    ...practiceQuestion(id, index + 1),
    topic,
    difficulty: 'middle',
    multiple: true,
    options: ids.map((_, option) => ({
      id: id * 10 + option + 1,
      position: option + 1,
      question_id: id,
      text: `Вариант ${option + 1}`,
    })),
  }))
  const review = {
    is_correct: false,
    explanation: 'Сверь набор методов.',
    topic: 'Интерфейсы в Go',
    sources: [
      {
        title: 'Interfaces',
        publisher: 'Go',
        url: 'https://go.dev/doc/effective_go#interfaces',
      },
    ],
    plan_task_id: 45,
    options: ids.map((id) => ({
      option_id: id,
      selected: id === 51 || id === 54,
      is_correct: id === 51 || id === 53,
      explanation: `Причина для ${id}`,
    })),
  }
  const fetch = jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(
      Response.json({
        id: 21,
        status: 'active',
        total_questions: 3,
        questions,
      }),
    )
    .mockResolvedValueOnce(Response.json(review))
    .mockResolvedValueOnce(Response.json(review))
  const { signal } = new AbortController()
  await expect(
    api.startGeneratedPractice({ topic, difficulty: 'middle' }, signal),
  ).resolves.toMatchObject({
    id: 21,
    questions: questions.map(({ id }) => ({
      id,
      topic,
      difficulty: 'middle',
      multiple: true,
    })),
  })
  expect(fetch.mock.calls[0][1]?.body).toBe(
    JSON.stringify({
      mode: 'generated',
      topic,
      difficulty: 'middle',
      count: 3,
    }),
  )

  const selection = { sessionId: 21, questionId: 5, optionIds: [51, 54] }
  const result = await api.checkGeneratedAnswer(selection, ids, signal)
  expect(result).toMatchObject({
    topic: 'Интерфейсы в Go',
    sources: review.sources,
    planTaskId: 45,
  })
  expect(fetch.mock.calls[1][0]).toBe('/api/go/practice-sessions/21/answers')
  expect(fetch.mock.calls[1][1]?.body).toBe(
    JSON.stringify({ question_id: 5, option_ids: [51, 54] }),
  )
  expect(result.options[2]).toEqual({
    id: 53,
    selected: false,
    isCorrect: true,
    explanation: 'Причина для 53',
  })
  await expect(
    api.checkGeneratedAnswer({ ...selection, optionIds: [51] }, ids, signal),
  ).rejects.toBeInstanceOf(InvalidTrainerResponseError)
})

test('saves a review topic associated with the answered question', async () => {
  const fetch = jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(Response.json({ plan_task_id: 45 }))
  const { signal } = new AbortController()
  await expect(api.saveTopic(21, 5, signal)).resolves.toBe(45)
  expect(fetch).toHaveBeenCalledWith(
    '/api/go/practice-sessions/21/plan-topics/5',
    {
      method: 'PUT',
      credentials: 'include',
      headers: { 'X-SkillSprint-Request': '1' },
      body: undefined,
      signal,
    },
  )
})

test.each(['Resource not found', 'No questions match the filters'])(
  'returns an empty result for the server response %s',
  async (error) => {
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(Response.json({ error }, { status: 404 }))
    await expect(
      api.startPractice(new AbortController().signal),
    ).resolves.toBeNull()
  },
)

test.each([401, 403, 404, 409, 504])(
  'preserves HTTP status %i',
  async (status) => {
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(
        Response.json({ error: 'Route not found' }, { status }),
      )
    const response = api.startPractice(new AbortController().signal)
    await expect(response).rejects.toBeInstanceOf(TrainerHttpError)
    await expect(response).rejects.toMatchObject({ status })
  },
)

test('rejects options from a different question and answers with an invalid shape', async () => {
  const question = practiceQuestion(5, 1)
  question.options[0].question_id = 7
  jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(
      Response.json({
        id: 21,
        status: 'active',
        total_questions: 1,
        questions: [question],
      }),
    )
    .mockResolvedValueOnce(Response.json({ is_correct: 'false' }))
  const { signal } = new AbortController()
  await expect(api.startPractice(signal)).rejects.toBeInstanceOf(
    InvalidTrainerResponseError,
  )
  await expect(
    api.checkAnswer({ sessionId: 21, questionId: 5, optionId: 52 }, signal),
  ).rejects.toBeInstanceOf(InvalidTrainerResponseError)
})

test('rejects malformed JSON separately from HTTP failures', async () => {
  jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('broken JSON'))
  await expect(
    api.startPractice(new AbortController().signal),
  ).rejects.toBeInstanceOf(InvalidTrainerResponseError)
})

test('preserves cancellation before the request and during a late response', async () => {
  const controller = new AbortController()
  const fetch = jest.spyOn(globalThis, 'fetch').mockImplementation(async () => {
    controller.abort()
    return Response.json({ error: 'Resource not found' }, { status: 404 })
  })
  const preAborted = new AbortController()
  preAborted.abort()

  await expect(api.startPractice(preAborted.signal)).rejects.toMatchObject({
    name: 'AbortError',
  })
  expect(fetch).not.toHaveBeenCalled()
  await expect(api.startPractice(controller.signal)).rejects.toMatchObject({
    name: 'AbortError',
  })
})

test('discards a successful answer when the run is cancelled during body parsing', async () => {
  const controller = new AbortController()
  const response = Response.json({ is_correct: true })
  jest.spyOn(response, 'text').mockImplementation(async () => {
    controller.abort()
    return '{"is_correct":true}'
  })
  jest.spyOn(globalThis, 'fetch').mockResolvedValue(response)

  await expect(
    api.checkAnswer(
      { sessionId: 21, questionId: 5, optionId: 52 },
      controller.signal,
    ),
  ).rejects.toMatchObject({ name: 'AbortError' })
})
