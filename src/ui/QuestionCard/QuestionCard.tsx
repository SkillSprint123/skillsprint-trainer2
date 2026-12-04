import { useId, type RefObject } from 'react'
import arrow from '../../assets/arrow-right.svg?inline'
import type { Question } from '../../model/types'
import { useCss } from '../../styles/useCss'
import { AnswerOption } from '../AnswerOption/AnswerOption'
import { createQuestionCardStyles } from './styles'

const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

export function QuestionCard({
  question,
  position,
  total,
  selectedOptionId,
  result,
  pending,
  error,
  headingRef,
  onSelect,
  onAction,
  onRestart,
}: {
  question: Question
  position: number
  total: number
  selectedOptionId: number | null
  result: boolean | null
  pending: boolean
  error: string | null
  headingRef: RefObject<HTMLHeadingElement>
  onSelect: (id: number) => void
  onAction: () => void
  onRestart: () => void
}) {
  const questionId = useId()
  const styles = createQuestionCardStyles(
    useCss(),
    position / total,
    result,
    error !== null,
  )
  const checked = result !== null
  let action = 'Проверить ответ'
  if (checked) action = position === total ? 'Завершить' : 'Следующий вопрос'
  else if (pending) action = 'Проверяем…'
  else if (error) action = 'Повторить проверку'
  const feedback = checked
    ? result
      ? 'Верно!'
      : 'Неверно'
    : (error ??
      (pending
        ? 'Ждём результат проверки с сервера…'
        : 'Понимание важнее скорости'))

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
        disabled={checked || pending || error !== null}
      >
        {question.options.map((option, index) => (
          <AnswerOption
            key={option.id}
            option={option}
            name={questionId}
            letter={letters[index] ?? String(index + 1)}
            selected={option.id === selectedOptionId}
            result={result}
            onSelect={onSelect}
          />
        ))}
      </fieldset>
      <div className={styles.actions}>
        <p className={styles.feedback} role={error ? 'alert' : 'status'}>
          {feedback}
        </p>
        <button
          type="button"
          className={styles.button}
          disabled={selectedOptionId === null || pending}
          onClick={onAction}
        >
          {action}
          <span className={styles.icon} aria-hidden="true">
            <img src={arrow} width="24" height="24" alt="" />
          </span>
        </button>
      </div>
      {(pending || error) && (
        <button type="button" className={styles.restart} onClick={onRestart}>
          Начать заново
        </button>
      )}
    </section>
  )
}
