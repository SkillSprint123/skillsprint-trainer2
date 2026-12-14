import { z } from 'zod'

const id = z.number().int().positive().safe()
const text = z.string().trim().min(1)

export const answerOptionSchema = z.object({ id, text })
export const difficultySchema = z.enum(['junior', 'middle', 'senior'])
export const generationSettingsSchema = z.object({
  topic: z
    .string()
    .trim()
    .min(1)
    .refine((value) => Array.from(value).length <= 100),
  difficulty: difficultySchema,
})

export const questionSchema = z.object({
  id,
  topic: text,
  text,
  options: z.array(answerOptionSchema).length(4),
  multiple: z.literal(true).optional(),
  difficulty: difficultySchema.optional(),
})

export const practiceReviewSchema = z
  .object({
    is_correct: z.boolean(),
    explanation: text,
    topic: text.optional(),
    sources: z
      .array(
        z.object({
          title: text,
          publisher: text,
          url: z.string().url().startsWith('https://'),
        }),
      )
      .default([]),
    plan_task_id: id.optional(),
    options: z
      .array(
        z.object({
          option_id: id,
          selected: z.boolean(),
          is_correct: z.boolean(),
          explanation: text,
        }),
      )
      .length(4),
  })
  .refine(
    ({ is_correct, options }) =>
      new Set(options.map(({ option_id }) => option_id)).size ===
        options.length &&
      is_correct ===
        options.every((option) => option.selected === option.is_correct),
  )
  .transform(
    ({ is_correct, explanation, options, topic, sources, plan_task_id }) => ({
      isCorrect: is_correct,
      explanation,
      sources,
      ...(topic ? { topic } : {}),
      ...(plan_task_id ? { planTaskId: plan_task_id } : {}),
      options: options.map(
        ({ option_id, selected, is_correct, explanation }) => ({
          id: option_id,
          selected,
          isCorrect: is_correct,
          explanation,
        }),
      ),
    }),
  )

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
