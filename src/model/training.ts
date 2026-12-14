import type { PracticeReview, Question } from './types'

type TrainingQuestions = {
  sessionId: number | null
  questions: readonly Question[]
}

type LoadedTraining = TrainingQuestions & {
  progress?: { nextIndex: number | null; correctCount: number }
}

type TrainingRound = TrainingQuestions & {
  index: number
  correctCount: number
} & (
    | { phase: 'answering'; selectedOptionIds: number[] }
    | { phase: 'checking'; selectedOptionIds: number[] }
    | { phase: 'checkFailed'; selectedOptionIds: number[]; message: string }
    | {
        phase: 'checked'
        selectedOptionIds: number[]
        isCorrect: boolean
        review?: PracticeReview
      }
    | { phase: 'finished' }
  )

type TrainingState =
  | TrainingRound
  | { phase: 'setup' }
  | { phase: 'loading' }
  | { phase: 'empty' }
  | { phase: 'loadFailed'; message: string }

type TrainingAction =
  | { type: 'setup' }
  | { type: 'load' }
  | { type: 'loaded'; training: LoadedTraining | null }
  | { type: 'loadFailed'; message: string }
  | { type: 'select'; optionId: number }
  | { type: 'check' }
  | { type: 'checked'; isCorrect: boolean; review?: PracticeReview }
  | { type: 'checkFailed'; message: string }
  | { type: 'advance' }

export function createTraining(training: LoadedTraining | null): TrainingState {
  if (!training?.questions.length) return { phase: 'empty' }
  const { questions, sessionId, progress } = training
  const correctCount = progress?.correctCount ?? 0
  if (progress?.nextIndex === null) {
    return {
      questions,
      sessionId,
      correctCount,
      index: questions.length - 1,
      phase: 'finished',
    }
  }
  return {
    questions,
    sessionId,
    phase: 'answering',
    index: progress?.nextIndex ?? 0,
    correctCount,
    selectedOptionIds: [],
  }
}

export function trainingReducer(
  state: TrainingState,
  action: TrainingAction,
): TrainingState {
  switch (action.type) {
    case 'setup':
      return { phase: 'setup' }
    case 'load':
      return { phase: 'loading' }
    case 'loaded':
      return createTraining(action.training)
    case 'loadFailed':
      return { phase: 'loadFailed', message: action.message }
    case 'select': {
      if (
        state.phase !== 'answering' ||
        !state.questions[state.index].options.some(
          ({ id }) => id === action.optionId,
        )
      )
        return state
      const selection = state.selectedOptionIds
      const selectedOptionIds = state.questions[state.index].multiple
        ? selection.includes(action.optionId)
          ? selection.filter((id) => id !== action.optionId)
          : [...selection, action.optionId]
        : [action.optionId]
      return { ...state, selectedOptionIds }
    }

    case 'check': {
      if (
        (state.phase !== 'answering' && state.phase !== 'checkFailed') ||
        state.selectedOptionIds.length === 0
      )
        return state
      const { questions, sessionId, index, correctCount, selectedOptionIds } =
        state
      return {
        phase: 'checking',
        questions,
        sessionId,
        index,
        correctCount,
        selectedOptionIds,
      }
    }

    case 'checked':
      if (state.phase !== 'checking') return state
      return {
        ...state,
        phase: 'checked',
        isCorrect: action.isCorrect,
        review: action.review,
        correctCount: state.correctCount + Number(action.isCorrect),
      }

    case 'checkFailed':
      if (state.phase !== 'checking') return state
      return { ...state, phase: 'checkFailed', message: action.message }

    case 'advance': {
      if (state.phase !== 'checked') return state
      const { questions, sessionId, index, correctCount } = state
      if (index === questions.length - 1)
        return { phase: 'finished', questions, sessionId, index, correctCount }
      return {
        phase: 'answering',
        questions,
        sessionId,
        index: index + 1,
        correctCount,
        selectedOptionIds: [],
      }
    }
  }
}
