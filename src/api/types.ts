import type { z } from 'zod'
import type {
  answerRequestSchema,
  checkAnswerSchema,
  practiceSchema,
} from './schemas'

export type Practice = z.infer<typeof practiceSchema>
export type AnswerRequest = z.infer<typeof answerRequestSchema>
export type AnswerResult = z.infer<typeof checkAnswerSchema>
