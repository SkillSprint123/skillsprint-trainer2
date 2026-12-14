import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { generationSettingsSchema } from '../../model/schemas'
import type { TrainerEntry } from '../../model/trainerEntry'
import type { GenerationSettings } from '../../model/types'
import { useTraining } from '../../model/useTraining'
import { useCss } from '../../styles/useCss'
import { QuestionCard } from '../QuestionCard/QuestionCard'
import { createTrainerScreenStyles } from './styles'

export function TrainerScreen({
  apiBaseUrl,
  entry,
  clearLinkedSession,
}: {
  apiBaseUrl: string
  entry: TrainerEntry
  clearLinkedSession: () => void
}) {
  const {
    training,
    dispatch,
    start,
    setup,
    restore,
    check,
    topicSave,
    saveTopic,
  } = useTraining(apiBaseUrl, entry.sessionId)
  const [settings, setSettings] = useState<GenerationSettings>(entry.settings)
  const [linkedSessionId, setLinkedSessionId] = useState(entry.sessionId)
  const [mode, setMode] = useState<'bank' | 'generated'>(
    entry.sessionId === undefined ? 'bank' : 'generated',
  )
  const [topicError, setTopicError] = useState('')
  const styles = createTrainerScreenStyles(useCss())
  const headingRef = useRef<HTMLHeadingElement>(null)
  const focusHeading = useRef(entry.sessionId !== undefined)
  const statusId = useId()
  const focusId = useId()
  const topicErrorId = useId()
  const index = 'index' in training ? training.index : null

  useLayoutEffect(() => {
    if (focusHeading.current && training.phase !== 'loading') {
      focusHeading.current = false
      headingRef.current?.focus()
    }
  }, [index, training.phase])

  function launch(selection: 'bank' | 'generated') {
    focusHeading.current = true
    setMode(selection)
    start(selection === 'generated' ? settings : undefined)
  }

  function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = generationSettingsSchema.safeParse(settings)
    if (!parsed.success) {
      setTopicError('Укажи тему длиной до 100 символов.')
      return
    }
    setTopicError('')
    launch('generated')
  }

  function openSettings() {
    focusHeading.current = true
    setTopicError('')
    if (linkedSessionId !== undefined) {
      const question =
        'questions' in training ? training.questions[0] : undefined
      if (question?.difficulty)
        setSettings({ topic: question.topic, difficulty: question.difficulty })
      clearLinkedSession()
      setLinkedSessionId(undefined)
    }
    setup()
  }

  function retry() {
    if (linkedSessionId === undefined) launch(mode)
    else {
      focusHeading.current = true
      restore(linkedSessionId)
    }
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
  if (training.phase === 'setup') {
    content = (
      <section className={styles.summary} aria-labelledby={statusId}>
        <h2
          id={statusId}
          ref={headingRef}
          tabIndex={-1}
          className={styles.title}
        >
          Тренировка с AI
        </h2>
        <p className={styles.score}>
          Выбери тему и уровень. AI подготовит три вопроса.
        </p>
        <form onSubmit={generate}>
          <div className={styles.fields}>
            <label>
              Тема
              <input
                type="text"
                required
                placeholder="Например, замыкания в JavaScript"
                value={settings.topic}
                aria-invalid={Boolean(topicError)}
                aria-describedby={topicError ? topicErrorId : undefined}
                onChange={(event) => {
                  setTopicError('')
                  setSettings({ ...settings, topic: event.target.value })
                }}
              />
            </label>
            <label>
              Уровень
              <select
                value={settings.difficulty}
                onChange={(event) => {
                  const difficulty =
                    generationSettingsSchema.shape.difficulty.parse(
                      event.target.value,
                    )
                  setSettings({ ...settings, difficulty })
                }}
              >
                <option value="junior">Junior</option>
                <option value="middle">Middle</option>
                <option value="senior">Senior</option>
              </select>
            </label>
          </div>
          {topicError && (
            <p id={topicErrorId} className={styles.fieldError} role="alert">
              {topicError}
            </p>
          )}
          <div className={styles.setupActions}>
            <button type="submit" className={styles.restart}>
              Сгенерировать вопросы
            </button>
            <button
              type="button"
              className={styles.secondary}
              onClick={() => launch('bank')}
            >
              Готовые вопросы по JavaScript
            </button>
          </div>
        </form>
      </section>
    )
  } else if (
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
            ? linkedSessionId !== undefined
              ? 'Открываем тренировку'
              : mode === 'generated'
                ? 'Генерируем вопросы'
                : 'Загрузка тренировки'
            : failed
              ? 'Не удалось начать тренировку'
              : 'Пока нет вопросов'}
        </h2>
        <p className={styles.score} role={failed ? 'alert' : 'status'}>
          {loading
            ? linkedSessionId !== undefined
              ? 'Загружаем вопросы и сохранённый результат…'
              : mode === 'generated'
                ? `${settings.topic} · ${settings.difficulty}`
                : 'Загружаем вопросы и варианты ответов…'
            : failed
              ? training.message
              : 'На сервере пока нет доступных вопросов по JavaScript.'}
        </p>
        <div className={styles.setupActions}>
          {!loading && (
            <button type="button" className={styles.restart} onClick={retry}>
              Повторить загрузку
            </button>
          )}
          <button
            type="button"
            className={styles.secondary}
            onClick={openSettings}
          >
            К настройкам тренировки
          </button>
        </div>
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
        <button
          type="button"
          className={styles.restart}
          onClick={mode === 'generated' ? openSettings : () => launch('bank')}
        >
          {mode === 'generated' ? 'Новая тренировка' : 'Начать заново'}
        </button>
      </section>
    )
  } else {
    content = (
      <QuestionCard
        question={training.questions[training.index]}
        position={training.index + 1}
        total={training.questions.length}
        selectedOptionIds={training.selectedOptionIds}
        result={training.phase === 'checked' ? training.isCorrect : null}
        review={training.phase === 'checked' ? training.review : undefined}
        topicSave={topicSave}
        pending={training.phase === 'checking'}
        error={training.phase === 'checkFailed' ? training.message : null}
        headingRef={headingRef}
        onSelect={(optionId) => dispatch({ type: 'select', optionId })}
        onAction={handleQuestionAction}
        onSaveTopic={saveTopic}
        onRestart={mode === 'generated' ? openSettings : () => launch('bank')}
      />
    )
  }

  return (
    <div className={styles.screen}>
      {content}
      {mode === 'bank' && training.phase !== 'setup' && (
        <aside className={styles.focus} aria-labelledby={focusId}>
          <h2 id={focusId} className={styles.focusTitle}>
            Сейчас в фокусе
          </h2>
          <p className={styles.focusText}>
            JavaScript и React — основа твоего следующего собеседования.
          </p>
        </aside>
      )}
    </div>
  )
}
