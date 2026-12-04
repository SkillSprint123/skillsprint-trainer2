import type { NanoContext } from '@skillsprint/contracts'
import type { ZodType, ZodTypeDef } from 'zod'
import {
  answerRequestSchema,
  checkAnswerSchema,
  emptyPracticeSchema,
  practiceQuestionCount,
  practiceSchema,
} from './schemas'
import type { AnswerRequest, AnswerResult, Practice } from './types'

export class TrainerHttpError extends Error {
  constructor(readonly status: number) {
    super(`SkillSprint API: HTTP ${status}`)
    this.name = 'TrainerHttpError'
  }
}

export class InvalidTrainerResponseError extends Error {
  constructor(cause: unknown) {
    super('Unexpected Trainer API response', { cause })
    this.name = 'InvalidTrainerResponseError'
  }
}

async function decode<T>(
  response: Response,
  schema: ZodType<T, ZodTypeDef, unknown>,
  signal: AbortSignal,
): Promise<T> {
  if (!response.ok) throw new TrainerHttpError(response.status)
  const body = await response.text()
  signal.throwIfAborted()
  let data: unknown
  try {
    data = JSON.parse(body)
  } catch (error) {
    throw new InvalidTrainerResponseError(error)
  }
  const result = schema.safeParse(data)
  if (!result.success) throw new InvalidTrainerResponseError(result.error)
  return result.data
}

export function createTrainerApi({
  apiBaseUrl,
}: Pick<NanoContext, 'apiBaseUrl'>) {
  const baseUrl = apiBaseUrl.replace(/\/+$/, '')

  async function post(path: string, body: object, signal: AbortSignal) {
    signal.throwIfAborted()
    const response = await fetch(baseUrl + path, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-SkillSprint-Request': '1',
      },
      body: JSON.stringify(body),
      signal,
    })
    signal.throwIfAborted()
    return response
  }

  return {
    async startPractice(signal: AbortSignal): Promise<Practice | null> {
      const response = await post(
        '/practice-sessions',
        { topic: 'JavaScript', count: practiceQuestionCount },
        signal,
      )
      if (response.status === 404) {
        // The API also uses 404 for unregistered routes, including /api/browser.
        const body: unknown = await response.json().catch(() => undefined)
        signal.throwIfAborted()
        if (emptyPracticeSchema.safeParse(body).success) return null
      }
      return decode(response, practiceSchema, signal)
    },

    async checkAnswer(
      answer: AnswerRequest,
      signal: AbortSignal,
    ): Promise<AnswerResult> {
      const { sessionId, questionId, optionId } =
        answerRequestSchema.parse(answer)
      const response = await post(
        `/questions/${questionId}/check`,
        { option_id: optionId, session_id: sessionId },
        signal,
      )
      return decode(response, checkAnswerSchema, signal)
    },
  }
}
