import { z } from 'zod'

const id = z.number().int().positive().safe()
const text = z.string().trim().min(1)

export const answerOptionSchema = z.object({ id, text })

export const questionSchema = z.object({
  id,
  topic: z.literal('JavaScript'),
  text,
  options: z.array(answerOptionSchema).length(4),
})

const demoQuestionSchema = questionSchema
  .extend({ correctOptionId: id })
  .refine(
    ({ options }) => new Set(options.map((option) => option.id)).size === 4,
    {
      path: ['options'],
      message: 'Option IDs must be unique within a question',
    },
  )
  .refine(
    ({ options, correctOptionId }) =>
      options.some((option) => option.id === correctOptionId),
    { path: ['correctOptionId'], message: 'The correct option must exist' },
  )

export const demoQuestionsSchema = z
  .array(demoQuestionSchema)
  .length(3)
  .refine(
    (questions) => new Set(questions.map((question) => question.id)).size === 3,
    { message: 'Question IDs must be unique' },
  )
