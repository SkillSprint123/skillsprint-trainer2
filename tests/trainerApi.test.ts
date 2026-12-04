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
