import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { useTraining } from '../../model/useTraining'
import { useCss } from '../../styles/useCss'
import { QuestionCard } from '../QuestionCard/QuestionCard'
import { createTrainerScreenStyles } from './styles'

export function TrainerScreen({ apiBaseUrl }: { apiBaseUrl: string }) {
  const { training, dispatch, start, check } = useTraining(apiBaseUrl)
  const styles = createTrainerScreenStyles(useCss())
  const headingRef = useRef<HTMLHeadingElement>(null)
  const focusHeading = useRef(false)
  const statusId = useId()
  const focusId = useId()
  const index = 'index' in training ? training.index : null

  useLayoutEffect(() => {
    if (focusHeading.current && training.phase !== 'loading') {
      focusHeading.current = false
      headingRef.current?.focus()
    }
  }, [index, training.phase])

  function restart() {
    focusHeading.current = true
    start()
  }

  function handleQuestionAction() {
    if (training.phase === 'checked') {
      focusHeading.current = true
      dispatch({ type: 'advance' })
    } else {
      check()
    }
  }

  let content: ReactNode
  if (
    training.phase === 'loading' ||
    training.phase === 'loadFailed' ||
    training.phase === 'empty'
  ) {
    const loading = training.phase === 'loading'
    const failed = training.phase === 'loadFailed'
    content = (
      <section className={styles.summary} aria-labelledby={statusId}>
        <h2
          id={statusId}
          ref={headingRef}
          tabIndex={-1}
          className={styles.title}
        >
          {loading
            ? 'Загрузка тренировки'
            : failed
              ? 'Не удалось начать тренировку'
              : 'Пока нет вопросов'}
        </h2>
        <p className={styles.score} role={failed ? 'alert' : 'status'}>
          {loading
            ? 'Загружаем вопросы и варианты ответов…'
            : failed
              ? training.message
              : 'На сервере пока нет доступных вопросов по JavaScript.'}
        </p>
        {!loading && (
          <button type="button" className={styles.restart} onClick={restart}>
            Повторить загрузку
          </button>
        )}
      </section>
    )
  } else if (training.phase === 'finished') {
    content = (
      <section className={styles.summary} aria-labelledby={statusId}>
        <h2
          id={statusId}
          ref={headingRef}
          tabIndex={-1}
          className={styles.title}
        >
          Тренировка завершена
        </h2>
        <p className={styles.score}>
          Правильных ответов: {training.correctCount} из{' '}
          {training.questions.length}
        </p>
        <button type="button" className={styles.restart} onClick={restart}>
          Начать заново
        </button>
      </section>
    )
  } else {
    content = (
      <QuestionCard
        question={training.questions[training.index]}
        position={training.index + 1}
        total={training.questions.length}
        selectedOptionId={training.selectedOptionId}
        result={training.phase === 'checked' ? training.isCorrect : null}
        pending={training.phase === 'checking'}
        error={training.phase === 'checkFailed' ? training.message : null}
        headingRef={headingRef}
        onSelect={(optionId) => dispatch({ type: 'select', optionId })}
        onAction={handleQuestionAction}
        onRestart={restart}
      />
    )
  }

  return (
    <div className={styles.screen}>
      {content}
      <aside className={styles.focus} aria-labelledby={focusId}>
        <h2 id={focusId} className={styles.focusTitle}>
          Сейчас в фокусе
        </h2>
        <p className={styles.focusText}>
          JavaScript и React — основа твоего следующего собеседования.
        </p>
      </aside>
    </div>
  )
}
