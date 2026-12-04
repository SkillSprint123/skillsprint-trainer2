import { useId, useLayoutEffect, useReducer, useRef } from 'react'
import { questions } from '../../model/demoQuestions'
import { initialTraining, trainingReducer } from '../../model/training'
import { useCss } from '../../styles/useCss'
import { QuestionCard } from '../QuestionCard/QuestionCard'
import { createTrainerScreenStyles } from './styles'

export function TrainerScreen() {
  const [training, dispatch] = useReducer(trainingReducer, initialTraining)
  const styles = createTrainerScreenStyles(useCss())
  const headingRef = useRef<HTMLHeadingElement>(null)
  const focusHeading = useRef(false)
  const summaryId = useId()
  const focusId = useId()

  useLayoutEffect(() => {
    if (focusHeading.current) {
      focusHeading.current = false
      headingRef.current?.focus()
    }
  }, [training.index, training.phase])

  function handleQuestionAction() {
    if (training.phase === 'checked') {
      focusHeading.current = true
      dispatch({ type: 'advance' })
    } else {
      dispatch({ type: 'check' })
    }
  }

  return (
    <div className={styles.screen}>
      {training.phase === 'finished' ? (
        <section className={styles.summary} aria-labelledby={summaryId}>
          <h2
            id={summaryId}
            ref={headingRef}
            tabIndex={-1}
            className={styles.title}
          >
            Тренировка завершена
          </h2>
          <p className={styles.score}>
            Правильных ответов: {training.correctCount} из {questions.length}
          </p>
          <button
            type="button"
            className={styles.restart}
            onClick={() => {
              focusHeading.current = true
              dispatch({ type: 'restart' })
            }}
          >
            Начать заново
          </button>
        </section>
      ) : (
        <QuestionCard
          question={questions[training.index]}
          position={training.index + 1}
          total={questions.length}
          selectedOptionId={training.selectedOptionId}
          result={training.phase === 'checked' ? training.isCorrect : null}
          headingRef={headingRef}
          onSelect={(optionId) => dispatch({ type: 'select', optionId })}
          onAction={handleQuestionAction}
        />
      )}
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
