import { demoQuestionsSchema } from './schemas'
import type { Question } from './types'

const demoQuestions = demoQuestionsSchema.parse([
  {
    id: 1,
    topic: 'JavaScript',
    text: 'Что сохраняет функция, образующая замыкание?',
    options: [
      { id: 11, text: 'Только свои аргументы' },
      { id: 12, text: 'Доступ к переменным внешней области видимости' },
      { id: 13, text: 'Копию всех глобальных переменных' },
      { id: 14, text: 'Только возвращаемое значение' },
    ],
    correctOptionId: 12,
  },
  {
    id: 2,
    topic: 'JavaScript',
    text: 'Что вернёт выражение typeof null?',
    options: [
      { id: 21, text: 'Строку «null»' },
      { id: 22, text: 'Строку «undefined»' },
      { id: 23, text: 'Строку «object»' },
      { id: 24, text: 'Значение null' },
    ],
    correctOptionId: 23,
  },
  {
    id: 3,
    topic: 'JavaScript',
    text: 'Какой результат даст вызов [1, 2, 3].map(n => n * 2)?',
    options: [
      { id: 31, text: 'Новый массив [2, 4, 6]' },
      { id: 32, text: 'Исходный массив [1, 2, 3]' },
      { id: 33, text: 'Число 12' },
      { id: 34, text: 'Новый массив [1, 4, 9]' },
    ],
    correctOptionId: 31,
  },
])

export const questions: readonly Question[] = demoQuestions.map(
  ({ id, topic, text, options }) => ({ id, topic, text, options }),
)

export function isCorrectAnswer(questionId: number, optionId: number): boolean {
  const question = demoQuestions.find(({ id }) => id === questionId)
  return question?.correctOptionId === optionId
}
