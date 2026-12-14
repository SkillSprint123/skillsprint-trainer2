import type { NanoContext } from '@skillsprint/contracts'
import type { ZodType, ZodTypeDef } from 'zod'
import {
  answerRequestSchema,
  checkAnswerSchema,
  emptyPracticeSchema,
  generatedSelectionSchema,
  linkedPracticeSchema,
  practiceQuestionCount,
  practiceSchema,
  savedTopicSchema,
} from './schemas'
import type { AnswerRequest, AnswerResult, Practice } from './types'
import {
  generationSettingsSchema,
  practiceReviewSchema,
} from '../model/schemas'
import type { GenerationSettings } from '../model/types'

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

  async function write(
    path: string,
    body: object | undefined,
    signal: AbortSignal,
    method: 'POST' | 'PUT' = 'POST',
  ) {
    signal.throwIfAborted()
    const response = await fetch(baseUrl + path, {
      method,
      credentials: 'include',
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        'X-SkillSprint-Request': '1',
      },
      body: JSON.stringify(body),
      signal,
    })
    signal.throwIfAborted()
    return response
  }

  return {
    async loadPractice(sessionId: number, signal: AbortSignal) {
      signal.throwIfAborted()
      const response = await fetch(
        `${baseUrl}/practice-sessions/${sessionId}`,
        {
          credentials: 'include',
          cache: 'no-store',
          signal,
        },
      )
      signal.throwIfAborted()
      const practice = await decode(response, linkedPracticeSchema, signal)
      if (practice.id !== sessionId)
        throw new InvalidTrainerResponseError('Unexpected practice session ID')
      return practice
    },

    async startPractice(signal: AbortSignal): Promise<Practice | null> {
      const response = await write(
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

    async startGeneratedPractice(
      settings: GenerationSettings,
      signal: AbortSignal,
    ): Promise<Practice> {
      const { topic, difficulty } = generationSettingsSchema.parse(settings)
      const response = await write(
        '/practice-sessions',
        {
          mode: 'generated',
          topic,
          difficulty,
          count: practiceQuestionCount,
        },
        signal,
      )
      const practice = await decode(response, practiceSchema, signal)
      if (
        practice.questions.length !== practiceQuestionCount ||
        practice.questions.some(
          (question) =>
            !question.multiple ||
            question.topic !== topic ||
            question.difficulty !== difficulty,
        )
      ) {
        throw new InvalidTrainerResponseError(
          'Unexpected generated practice settings',
        )
      }
      return practice
    },

    async checkAnswer(
      answer: AnswerRequest,
      signal: AbortSignal,
    ): Promise<AnswerResult> {
      const { sessionId, questionId, optionId } =
        answerRequestSchema.parse(answer)
      const response = await write(
        `/questions/${questionId}/check`,
        { option_id: optionId, session_id: sessionId },
        signal,
      )
      return decode(response, checkAnswerSchema, signal)
    },

    async checkGeneratedAnswer(
      selection: { sessionId: number; questionId: number; optionIds: number[] },
      availableOptionIds: readonly number[],
      signal: AbortSignal,
    ) {
      const { sessionId, questionId, optionIds } =
        generatedSelectionSchema.parse(selection)
      const response = await write(
        `/practice-sessions/${sessionId}/answers`,
        { question_id: questionId, option_ids: optionIds },
        signal,
      )
      const review = await decode(response, practiceReviewSchema, signal)
      if (
        review.options.some(
          (option) =>
            !availableOptionIds.includes(option.id) ||
            option.selected !== optionIds.includes(option.id),
        )
      ) {
        throw new InvalidTrainerResponseError(
          'Review does not match the submitted question and selections',
        )
      }
      return review
    },

    async saveTopic(
      sessionId: number,
      questionId: number,
      signal: AbortSignal,
    ) {
      const response = await write(
        `/practice-sessions/${sessionId}/plan-topics/${questionId}`,
        undefined,
        signal,
        'PUT',
      )
      const { plan_task_id } = await decode(response, savedTopicSchema, signal)
      return plan_task_id
    },
  }
}
