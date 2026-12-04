import { useId, type RefObject } from 'react'
import arrow from '../../assets/arrow-right.svg?inline'
import type { Question } from '../../model/types'
import { useCss } from '../../styles/useCss'
import { AnswerOption } from '../AnswerOption/AnswerOption'
import { createQuestionCardStyles } from './styles'

const letters = ['A', 'B', 'C', 'D']

export function QuestionCard({
  question,
  position,
  total,
  selectedOptionId,
  result,
  headingRef,
  onSelect,
  onAction,
}: {
  question: Question
  position: number
  total: number
  selectedOptionId: number | null
  result: boolean | null
  headingRef: RefObject<HTMLHeadingElement>
  onSelect: (id: number) => void
  onAction: () => void
}) {
  const questionId = useId()
  const styles = createQuestionCardStyles(useCss(), position / total, result)
  const checked = result !== null
  const action = !checked
    ? 'Проверить ответ'
    : position === total
      ? 'Завершить'
      : 'Следующий вопрос'
  const feedback = checked
    ? result
      ? 'Верно!'
      : 'Неверно'
    : 'Понимание важнее скорости'

  return (
    <section className={styles.card} aria-labelledby={questionId}>
      <div className={styles.meta}>
        <span className={styles.topic}>{question.topic}</span>
        <span>
          Вопрос {position} из {total}
        </span>
      </div>
      <div
        className={styles.track}
        role="progressbar"
        aria-label="Прогресс тренировки"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={position}
      >
        <div className={styles.fill} />
      </div>
      <h2
        id={questionId}
        ref={headingRef}
        tabIndex={-1}
        className={styles.question}
      >
        {question.text}
      </h2>
      <fieldset
        className={styles.options}
        aria-labelledby={questionId}
        disabled={checked}
      >
        {question.options.map((option, index) => (
          <AnswerOption
            key={option.id}
            option={option}
            name={questionId}
            letter={letters[index]}
            selected={option.id === selectedOptionId}
            result={result}
            onSelect={onSelect}
          />
        ))}
      </fieldset>
      <div className={styles.actions}>
        <p className={styles.feedback} role="status">
          {feedback}
        </p>
        <button
          type="button"
          className={styles.button}
          disabled={selectedOptionId === null}
          onClick={onAction}
        >
          {action}
          <span className={styles.icon} aria-hidden="true">
            <img src={arrow} width="24" height="24" alt="" />
          </span>
        </button>
      </div>
    </section>
  )
}
