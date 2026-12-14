import type { z } from 'zod'
import type {
  answerOptionSchema,
  generationSettingsSchema,
  practiceReviewSchema,
  questionSchema,
} from './schemas'

export type AnswerOption = z.infer<typeof answerOptionSchema>
export type Question = z.infer<typeof questionSchema>
export type GenerationSettings = z.infer<typeof generationSettingsSchema>
export type PracticeReview = z.infer<typeof practiceReviewSchema>
export type OptionReview = PracticeReview['options'][number]
export type TopicSave =
  | { phase: 'saving' }
  | { phase: 'saved' }
  | { phase: 'failed'; message: string }
