import type { z } from 'zod'
import type { answerOptionSchema, questionSchema } from './schemas'

export type AnswerOption = z.infer<typeof answerOptionSchema>
export type Question = z.infer<typeof questionSchema>
