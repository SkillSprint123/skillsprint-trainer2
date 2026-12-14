import { expect, test } from '@jest/globals'
import { isCorrectAnswer, questions } from '../src/model/demoQuestions'
import { demoQuestionsSchema } from '../src/model/schemas'
import { createTraining, trainingReducer } from '../src/model/training'

const demo = { sessionId: null, questions }
const initialTraining = createTraining(demo)

test('exposes three JavaScript questions with four distinct options and no key', () => {
  expect(questions).toHaveLength(3)
  expect(new Set(questions.map(({ id }) => id)).size).toBe(3)
  for (const question of questions) {
    expect(question.topic).toBe('JavaScript')
    expect(question.options).toHaveLength(4)
    expect(new Set(question.options.map(({ id }) => id)).size).toBe(4)
    expect(question).not.toHaveProperty('correctOptionId')
    expect(
      question.options.filter((option) =>
        isCorrectAnswer(question.id, option.id),
      ),
    ).toHaveLength(1)
  }
  expect(questions[0].options.map(({ text }) => text)).toEqual([
    'Только свои аргументы',
    'Доступ к переменным внешней области видимости',
    'Копию всех глобальных переменных',
    'Только возвращаемое значение',
  ])
})

test('validates identities, cardinality and answer references', () => {
  const data = questions.map((question) => ({
    ...question,
    correctOptionId: question.options[0].id,
  }))
  const [first, second, third] = data
  expect(demoQuestionsSchema.safeParse(data).success).toBe(true)
  expect(demoQuestionsSchema.safeParse(data.slice(1)).success).toBe(false)
  expect(demoQuestionsSchema.safeParse([first, second, second]).success).toBe(
    false,
  )
  expect(
    demoQuestionsSchema.safeParse([
      { ...first, options: first.options.slice(1) },
      second,
      third,
    ]).success,
  ).toBe(false)
  expect(
    demoQuestionsSchema.safeParse([
      { ...first, options: first.options.map(() => first.options[0]) },
      second,
      third,
    ]).success,
  ).toBe(false)
  expect(
    demoQuestionsSchema.safeParse([
      { ...first, correctOptionId: second.correctOptionId },
      second,
      third,
    ]).success,
  ).toBe(false)
})

test('requires a valid selection and scores each answer only once', () => {
  expect(trainingReducer(initialTraining, { type: 'check' })).toBe(
    initialTraining,
  )
  expect(trainingReducer(initialTraining, { type: 'advance' })).toBe(
    initialTraining,
  )
  expect(
    trainingReducer(initialTraining, { type: 'select', optionId: 23 }),
  ).toBe(initialTraining)
  const firstChoice = trainingReducer(initialTraining, {
    type: 'select',
    optionId: 11,
  })
  const changedChoice = trainingReducer(firstChoice, {
    type: 'select',
    optionId: 12,
  })
  const checking = trainingReducer(changedChoice, { type: 'check' })
  const checked = trainingReducer(checking, {
    type: 'checked',
    isCorrect: true,
  })
  expect(checked).toMatchObject({
    phase: 'checked',
    selectedOptionIds: [12],
    isCorrect: true,
    correctCount: 1,
  })
  expect(trainingReducer(checked, { type: 'check' })).toBe(checked)
  expect(trainingReducer(checked, { type: 'checked', isCorrect: true })).toBe(
    checked,
  )
  expect(trainingReducer(checked, { type: 'select', optionId: 11 })).toBe(
    checked,
  )
})

test('progresses through three questions, counts mixed results and restarts', () => {
  let state = initialTraining
  for (const [index, optionId] of [12, 21, 31].entries()) {
    expect(state).toMatchObject({
      phase: 'answering',
      index,
      selectedOptionIds: [],
    })
    state = trainingReducer(state, { type: 'select', optionId })
    state = trainingReducer(state, { type: 'check' })
    state = trainingReducer(state, { type: 'checked', isCorrect: index !== 1 })
    expect(state).toMatchObject({ phase: 'checked', isCorrect: index !== 1 })
    state = trainingReducer(state, { type: 'advance' })
  }
  expect(state).toMatchObject({ phase: 'finished', index: 2, correctCount: 2 })
  expect(trainingReducer(state, { type: 'loaded', training: demo })).toEqual(
    initialTraining,
  )
})
