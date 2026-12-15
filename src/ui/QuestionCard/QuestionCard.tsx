import { useId, useLayoutEffect, useRef, type RefObject } from 'react'
import arrow from '../../assets/arrow-right.svg?inline'
import type { PracticeReview, Question, TopicSave } from '../../model/types'
import { useCss } from '../../styles/useCss'
import { AnswerOption } from '../AnswerOption/AnswerOption'
import { ReviewMaterials } from './ReviewMaterials'
import { createQuestionCardStyles } from './styles'

const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const levelNames = { junior: 'Junior', middle: 'Middle', senior: 'Senior' }

export function QuestionCard({
  question,
  position,
  total,
  selectedOptionIds,
  result,
  review,
  topicSave,
  pending,
  error,
  headingRef,
  onSelect,
  onAction,
  onRestart,
  onSaveTopic,
}: {
  question: Question
  position: number
  total: number
  selectedOptionIds: readonly number[]
  result: boolean | null
  review?: PracticeReview
  topicSave?: TopicSave
  pending: boolean
  error: string | null
  headingRef: RefObject<HTMLHeadingElement>
  onSelect: (id: number) => void
  onAction: () => void
  onRestart: () => void
  onSaveTopic: () => void
}) {
  const questionId = useId()
  const reviewTitle = useRef<HTMLHeadingElement>(null)
  const styles = createQuestionCardStyles(
    useCss(),
    position / total,
    result,
    error !== null,
  )
  useLayoutEffect(() => {
    if (review) reviewTitle.current?.focus()
  }, [review])
  const checked = result !== null
  let action = 'Проверить ответ'
  if (checked) action = position === total ? 'Завершить' : 'Следующий вопрос'
  else if (pending) action = 'Проверяем…'
  else if (error) action = 'Повторить проверку'
  const feedback = checked
    ? result
      ? 'Верно!'
      : 'Неверно'
    : (error ?? (pending ? 'Ждём результат проверки с сервера…' : null))

  return (
    <section className={styles.card} aria-labelledby={questionId}>
      <div className={styles.meta}>
        <span className={styles.topic}>
          {question.topic}
          {question.difficulty && ` · ${levelNames[question.difficulty]}`}
        </span>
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
      {review && (
        <div className={styles.review}>
          <h3 ref={reviewTitle} tabIndex={-1}>
            {review.isCorrect
              ? 'Все варианты выбраны верно'
              : 'Есть ошибки в выборе'}
          </h3>
          <p>{review.explanation}</p>
        </div>
      )}
      {!checked && question.multiple && (
        <p className={styles.selectionHint}>Отметь все подходящие варианты.</p>
      )}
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
            selected={selectedOptionIds.includes(option.id)}
            result={result}
            multiple={question.multiple}
            review={review?.options.find((item) => item.id === option.id)}
            onSelect={onSelect}
          />
        ))}
      </fieldset>
      {review && (
        <ReviewMaterials
          review={review}
          topicSave={topicSave}
          onSave={onSaveTopic}
        />
      )}
      <div className={styles.actions}>
        {feedback && (!question.multiple || pending || error) && (
          <p className={styles.feedback} role={error ? 'alert' : 'status'}>
            {feedback}
          </p>
        )}
        {(question.multiple || pending || error) && (
          <button type="button" className={styles.restart} onClick={onRestart}>
            {question.multiple ? 'К настройкам тренировки' : 'Начать заново'}
          </button>
        )}
        <button
          type="button"
          className={styles.button}
          disabled={selectedOptionIds.length === 0 || pending}
          onClick={onAction}
        >
          {action}
          {!pending && (
            <img
              className={styles.icon}
              src={arrow}
              width="18"
              height="18"
              alt=""
            />
          )}
        </button>
      </div>
    </section>
  )
}
