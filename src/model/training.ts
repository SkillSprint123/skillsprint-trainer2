import type { Question } from './types'

type TrainingQuestions = {
  sessionId: number | null
  questions: readonly Question[]
}

type TrainingRound = TrainingQuestions & {
  index: number
  correctCount: number
} & (
    | { phase: 'answering'; selectedOptionId: number | null }
    | { phase: 'checking'; selectedOptionId: number }
    | { phase: 'checkFailed'; selectedOptionId: number; message: string }
    | { phase: 'checked'; selectedOptionId: number; isCorrect: boolean }
    | { phase: 'finished' }
  )

type TrainingState =
  | TrainingRound
  | { phase: 'loading' }
  | { phase: 'empty' }
  | { phase: 'loadFailed'; message: string }

type TrainingAction =
  | { type: 'load' }
  | { type: 'loaded'; training: TrainingQuestions | null }
  | { type: 'loadFailed'; message: string }
  | { type: 'select'; optionId: number }
  | { type: 'check' }
  | { type: 'checked'; isCorrect: boolean }
  | { type: 'checkFailed'; message: string }
  | { type: 'advance' }

export function createTraining(
  training: TrainingQuestions | null,
): TrainingState {
  if (!training?.questions.length) return { phase: 'empty' }
  return {
    ...training,
    phase: 'answering',
    index: 0,
    correctCount: 0,
    selectedOptionId: null,
  }
}

export function trainingReducer(
  state: TrainingState,
  action: TrainingAction,
): TrainingState {
  switch (action.type) {
    case 'load':
      return { phase: 'loading' }
    case 'loaded':
      return createTraining(action.training)
    case 'loadFailed':
      return { phase: 'loadFailed', message: action.message }
    case 'select':
      if (
        state.phase !== 'answering' ||
        !state.questions[state.index].options.some(
          ({ id }) => id === action.optionId,
        )
      )
        return state
      return { ...state, selectedOptionId: action.optionId }

    case 'check': {
      if (
        (state.phase !== 'answering' && state.phase !== 'checkFailed') ||
        state.selectedOptionId === null
      )
        return state
      const { questions, sessionId, index, correctCount, selectedOptionId } =
        state
      return {
        phase: 'checking',
        questions,
        sessionId,
        index,
        correctCount,
        selectedOptionId,
      }
    }

    case 'checked':
      if (state.phase !== 'checking') return state
      return {
        ...state,
        phase: 'checked',
        isCorrect: action.isCorrect,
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
        selectedOptionId: null,
      }
    }
  }
}
