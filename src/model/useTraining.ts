import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react'
import {
  createTrainerApi,
  InvalidTrainerResponseError,
  TrainerHttpError,
} from '../api/trainerApi'
import { isCorrectAnswer, questions } from './demoQuestions'
import { createTraining, trainingReducer } from './training'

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

export function useTraining(apiBaseUrl: string) {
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
      server ? { phase: 'loading' } : createTraining(demo),
  )
  const activeRequest = useRef<AbortController | null>(null)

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

  const start = useCallback(() => {
    cancelRequest()
    if (!api) {
      dispatch({ type: 'loaded', training: demo })
      return
    }
    dispatch({ type: 'load' })
    void runRequest(
      api.startPractice,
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
          message: requestMessage(
            error,
            'Не удалось загрузить вопросы и варианты ответов. Попробуй ещё раз.',
          ),
        }),
    )
  }, [api, cancelRequest, runRequest])

  useEffect(() => {
    if (api) start()
    return cancelRequest
  }, [api, cancelRequest, start])

  function check() {
    if (
      activeRequest.current ||
      (training.phase !== 'answering' && training.phase !== 'checkFailed') ||
      training.selectedOptionId === null
    )
      return

    const questionId = training.questions[training.index].id
    const optionId = training.selectedOptionId
    if (!api) {
      dispatch({ type: 'check' })
      dispatch({
        type: 'checked',
        isCorrect: isCorrectAnswer(questionId, optionId),
      })
      return
    }
    const sessionId = training.sessionId
    if (sessionId === null) return
    dispatch({ type: 'check' })
    // A retry sends the same selection and session ID, even if the first response was lost.
    void runRequest(
      (signal) => api.checkAnswer({ sessionId, questionId, optionId }, signal),
      ({ isCorrect }) => dispatch({ type: 'checked', isCorrect }),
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

  return { training, dispatch, start, check }
}
