import { z } from 'zod'
import { answerOptionSchema, questionSchema } from '../model/schemas'

const id = answerOptionSchema.shape.id
const position = z.number().int().positive().safe()

export const practiceQuestionCount = 3

const optionSchema = answerOptionSchema.extend({ question_id: id, position })

const practiceQuestionSchema = questionSchema
  .omit({ options: true })
  .extend({ position, options: z.array(optionSchema).nonempty() })
  .refine(
    (question) =>
      question.options.every((option) => option.question_id === question.id) &&
      new Set(question.options.map((option) => option.id)).size ===
        question.options.length,
    {
      path: ['options'],
      message: 'Options must belong to this question and have unique IDs',
    },
  )

export const practiceSchema = z
  .object({
    id,
    status: z.literal('active'),
    total_questions: z.number().int().min(1).max(practiceQuestionCount),
    questions: z
      .array(practiceQuestionSchema)
      .min(1)
      .max(practiceQuestionCount),
  })
  .refine(
    ({ questions, total_questions }) =>
      questions.length === total_questions &&
      new Set(questions.map((question) => question.id)).size ===
        questions.length &&
      new Set(questions.map((question) => question.position)).size ===
        questions.length,
    {
      path: ['questions'],
      message: 'Unexpected practice question count or order',
    },
  )
  .transform(({ id, questions }) => ({
    id,
    questions: questions
      .sort((a, b) => a.position - b.position)
      .map(({ id, topic, text, options }) => ({
        id,
        topic,
        text,
        options: options
          .sort((a, b) => a.position - b.position)
          .map(({ id, text }) => ({ id, text })),
      })),
  }))

export const checkAnswerSchema = z
  .object({ is_correct: z.boolean() })
  .transform(({ is_correct }) => ({ isCorrect: is_correct }))

export const answerRequestSchema = z.object({
  questionId: id,
  optionId: id,
  sessionId: id,
})

export const emptyPracticeSchema = z.object({
  error: z.enum(['Resource not found', 'No questions match the filters']),
})
