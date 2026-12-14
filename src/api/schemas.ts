import { z } from 'zod'
import {
  answerOptionSchema,
  difficultySchema,
  questionSchema,
} from '../model/schemas'

const id = answerOptionSchema.shape.id
const position = z.number().int().positive().safe()

export const practiceQuestionCount = 3

const optionSchema = answerOptionSchema.extend({ question_id: id, position })

const practiceQuestionSchema = questionSchema
  .omit({ options: true })
  .extend({
    position,
    options: z.array(optionSchema).nonempty(),
    difficulty: z.string().optional(),
  })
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
  .refine(
    ({ multiple, options, difficulty }) =>
      !multiple ||
      (options.length === 4 && difficultySchema.safeParse(difficulty).success),
  )

const practiceSessionSchema = z.object({
  id,
  total_questions: z.number().int().min(1).max(20),
  questions: z.array(practiceQuestionSchema).min(1).max(20),
})

type PracticeSession = z.infer<typeof practiceSessionSchema>

function hasExpectedQuestions({ questions, total_questions }: PracticeSession) {
  return (
    questions.length === total_questions &&
    questions.every(({ position }) => position <= total_questions) &&
    new Set(questions.map((question) => question.id)).size ===
      questions.length &&
    new Set(questions.map((question) => question.position)).size ===
      questions.length
  )
}

function toPractice({ id, questions }: PracticeSession) {
  return {
    id,
    questions: questions
      .sort((a, b) => a.position - b.position)
      .map(({ id, topic, text, options, multiple, difficulty }) => ({
        id,
        topic,
        text,
        ...(multiple
          ? { multiple, difficulty: difficultySchema.parse(difficulty) }
          : {}),
        options: options
          .sort((a, b) => a.position - b.position)
          .map(({ id, text }) => ({ id, text })),
      })),
  }
}

export const practiceSchema = practiceSessionSchema
  .extend({
    status: z.literal('active'),
    total_questions: z.number().int().min(1).max(practiceQuestionCount),
  })
  .refine(hasExpectedQuestions, {
    message: 'Unexpected practice question count or order',
  })
  .transform(toPractice)

export const linkedPracticeSchema = practiceSessionSchema
  .extend({
    status: z.enum(['active', 'completed']),
    answered_questions: z.number().int().nonnegative(),
    correct_answers: z.number().int().nonnegative(),
    current_position: z.number().int().nonnegative(),
  })
  .refine(hasExpectedQuestions, {
    message: 'Unexpected practice question count or order',
  })
  .refine(
    ({
      status,
      answered_questions,
      correct_answers,
      current_position,
      total_questions,
    }) =>
      correct_answers <= answered_questions &&
      (status === 'completed'
        ? answered_questions === total_questions && current_position === 0
        : answered_questions < total_questions &&
          current_position === answered_questions + 1),
    { message: 'Unexpected progress in practice session' },
  )
  .transform((session) => ({
    ...toPractice(session),
    progress: {
      nextIndex:
        session.status === 'completed' ? null : session.current_position - 1,
      correctCount: session.correct_answers,
    },
  }))

export const checkAnswerSchema = z
  .object({ is_correct: z.boolean() })
  .transform(({ is_correct }) => ({ isCorrect: is_correct }))

export const answerRequestSchema = z.object({
  questionId: id,
  optionId: id,
  sessionId: id,
})

export const generatedSelectionSchema = answerRequestSchema
  .omit({ optionId: true })
  .extend({ optionIds: z.array(id).min(1).max(4) })

export const savedTopicSchema = z.object({ plan_task_id: id })

export const emptyPracticeSchema = z.object({
  error: z.enum(['Resource not found', 'No questions match the filters']),
})
