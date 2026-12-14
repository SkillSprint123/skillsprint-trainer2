import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react'
import {
  createTrainerApi,
  InvalidTrainerResponseError,
  TrainerHttpError,
} from '../api/trainerApi'
import { isCorrectAnswer, questions } from './demoQuestions'
import { createTraining, trainingReducer } from './training'
import type { GenerationSettings, PracticeReview, TopicSave } from './types'

const demo = { sessionId: null, questions }

function requestMessage(error: unknown, fallback: string): string {
  if (error instanceof TrainerHttpError) {
    if (error.status === 401)
      return 'Сессия входа истекла. Войди снова в SkillSprint.'
    if (error.status === 403)
      return 'Нет доступа к тренировке. Проверь, что ты вошёл в SkillSprint.'
    if (error.status === 404)
      return 'Тренировка недоступна на настроенном адресе API.'
  }
  if (error instanceof InvalidTrainerResponseError)
    return 'Сервер прислал данные в неожиданном формате. Попробуй ещё раз.'
  return fallback
}

export function useTraining(apiBaseUrl: string, linkedSessionId?: number) {
  const api = useMemo(() => {
    // The shell and Interview use /api for local demo mode.
    const baseUrl = apiBaseUrl.trim().replace(/\/+$/, '')
    return baseUrl && baseUrl !== '/api'
      ? createTrainerApi({ apiBaseUrl: baseUrl })
      : null
  }, [apiBaseUrl])
  const [training, dispatch] = useReducer(
    trainingReducer,
    api !== null,
    (server): ReturnType<typeof trainingReducer> =>
      server
        ? { phase: linkedSessionId === undefined ? 'setup' : 'loading' }
        : createTraining(demo),
  )
  const activeRequest = useRef<AbortController | null>(null)
  const topicRequests = useRef(new Map<number, AbortController>())
  const [topicSaves, setTopicSaves] = useState<
    Partial<Record<number, TopicSave>>
  >({})

  const cancelRequest = useCallback(() => {
    const request = activeRequest.current
    activeRequest.current = null
    request?.abort()
  }, [])

  const runRequest = useCallback(
    async <T>(
      request: (signal: AbortSignal) => Promise<T>,
      onSuccess: (value: T) => void,
      onError: (error: unknown) => void,
    ) => {
      if (activeRequest.current) return
      const controller = new AbortController()
      activeRequest.current = controller
      // StrictMode cleans up its first effect before this microtask can send a POST.
      await Promise.resolve()
      if (activeRequest.current !== controller) return
      try {
        const value = await request(controller.signal)
        if (activeRequest.current === controller) onSuccess(value)
      } catch (error) {
        if (activeRequest.current === controller) onError(error)
      } finally {
        if (activeRequest.current === controller) activeRequest.current = null
      }
    },
    [],
  )

  function start(settings?: GenerationSettings) {
    cancelRequest()
    if (!api) {
      dispatch({ type: 'loaded', training: demo })
      return
    }
    dispatch({ type: 'load' })
    void runRequest(
      (signal) =>
        settings
          ? api.startGeneratedPractice(settings, signal)
          : api.startPractice(signal),
      (practice) =>
        dispatch({
          type: 'loaded',
          training: practice
            ? { sessionId: practice.id, questions: practice.questions }
            : null,
        }),
      (error) =>
        dispatch({
          type: 'loadFailed',
          message:
            settings &&
            error instanceof TrainerHttpError &&
            error.status === 503
              ? 'AI не смог подготовить вопросы. Повтори попытку или выбери готовые вопросы.'
              : requestMessage(
                  error,
                  settings
                    ? 'Не удалось сгенерировать вопросы по этой теме. Попробуй ещё раз.'
                    : 'Не удалось загрузить вопросы и варианты ответов. Попробуй ещё раз.',
                ),
        }),
    )
  }

  const restore = useCallback(
    (sessionId: number) => {
      if (!api) return
      cancelRequest()
      dispatch({ type: 'load' })
      void runRequest(
        (signal) => api.loadPractice(sessionId, signal),
        ({ id, questions, progress }) =>
          dispatch({
            type: 'loaded',
            training: { sessionId: id, questions, progress },
          }),
        (error) =>
          dispatch({
            type: 'loadFailed',
            message:
              error instanceof TrainerHttpError && error.status === 404
                ? 'Тренировка недоступна. Можно начать новую по этой теме.'
                : requestMessage(
                    error,
                    'Не удалось открыть тренировку. Попробуй ещё раз.',
                  ),
          }),
      )
    },
    [api, cancelRequest, runRequest],
  )

  useEffect(() => {
    const pending = topicRequests.current
    if (linkedSessionId !== undefined) restore(linkedSessionId)
    return () => {
      cancelRequest()
      pending.forEach((controller) => controller.abort())
      pending.clear()
    }
  }, [api, cancelRequest, linkedSessionId, restore])

  function setup() {
    cancelRequest()
    dispatch({ type: 'setup' })
  }

  function check() {
    if (
      activeRequest.current ||
      (training.phase !== 'answering' && training.phase !== 'checkFailed') ||
      training.selectedOptionIds.length === 0
    )
      return

    const question = training.questions[training.index]
    const optionIds = training.selectedOptionIds
    const optionId = optionIds[0]
    if (!api) {
      dispatch({ type: 'check' })
      dispatch({
        type: 'checked',
        isCorrect: isCorrectAnswer(question.id, optionId),
      })
      return
    }
    const sessionId = training.sessionId
    if (sessionId === null) return
    dispatch({ type: 'check' })
    // A retry sends the same selection and session ID, even if the first response was lost.
    void runRequest(
      async (
        signal,
      ): Promise<{ isCorrect: boolean; review?: PracticeReview }> => {
        if (!question.multiple)
          return api.checkAnswer(
            { sessionId, questionId: question.id, optionId },
            signal,
          )
        const review = await api.checkGeneratedAnswer(
          { sessionId, questionId: question.id, optionIds },
          question.options.map(({ id }) => id),
          signal,
        )
        return { isCorrect: review.isCorrect, review }
      },
      ({ isCorrect, review }) => {
        dispatch({ type: 'checked', isCorrect, review })
        window.dispatchEvent(new Event('skillsprint:progress'))
      },
      (error) =>
        dispatch({
          type: 'checkFailed',
          message: requestMessage(
            error,
            'Не удалось проверить ответ. Попробуй ещё раз.',
          ),
        }),
    )
  }

  const reviewQuestion =
    training.phase === 'checked'
      ? training.questions[training.index].id
      : undefined
  const topicSave =
    reviewQuestion === undefined ? undefined : topicSaves[reviewQuestion]

  async function saveTopic() {
    if (
      !api ||
      training.phase !== 'checked' ||
      training.sessionId === null ||
      training.isCorrect ||
      !training.review?.topic ||
      training.review.planTaskId ||
      reviewQuestion === undefined ||
      topicSave?.phase === 'saved' ||
      topicRequests.current.has(reviewQuestion)
    )
      return

    const controller = new AbortController()
    topicRequests.current.set(reviewQuestion, controller)
    const showSave = (value: TopicSave) => {
      setTopicSaves((current) => ({ ...current, [reviewQuestion]: value }))
    }
    showSave({ phase: 'saving' })
    try {
      await api.saveTopic(training.sessionId, reviewQuestion, controller.signal)
      if (controller.signal.aborted) return
      showSave({ phase: 'saved' })
      window.dispatchEvent(new Event('skillsprint:progress'))
    } catch (error) {
      if (controller.signal.aborted) return
      showSave({
        phase: 'failed',
        message: requestMessage(
          error,
          'Не удалось сохранить тему. Попробуй ещё раз.',
        ),
      })
    } finally {
      if (topicRequests.current.get(reviewQuestion) === controller)
        topicRequests.current.delete(reviewQuestion)
    }
  }

  return {
    training,
    dispatch,
    start,
    setup,
    restore,
    check,
    topicSave,
    saveTopic,
  }
}
