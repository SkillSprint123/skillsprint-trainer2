import { isCorrectAnswer, questions } from './demoQuestions'

type TrainingState = { index: number; correctCount: number } & (
  | { phase: 'answering'; selectedOptionId: number | null }
  | { phase: 'checked'; selectedOptionId: number; isCorrect: boolean }
  | { phase: 'finished' }
)

type TrainingAction =
  | { type: 'select'; optionId: number }
  | { type: 'check' }
  | { type: 'advance' }
  | { type: 'restart' }

export const initialTraining: TrainingState = {
  phase: 'answering',
  index: 0,
  correctCount: 0,
  selectedOptionId: null,
}

export function trainingReducer(
  state: TrainingState,
  action: TrainingAction,
): TrainingState {
  const question = questions[state.index]

  switch (action.type) {
    case 'select':
      if (
        state.phase !== 'answering' ||
        !question.options.some(({ id }) => id === action.optionId)
      )
        return state
      return { ...state, selectedOptionId: action.optionId }

    case 'check': {
      if (state.phase !== 'answering' || state.selectedOptionId === null)
        return state
      const isCorrect = isCorrectAnswer(question.id, state.selectedOptionId)
      return {
        ...state,
        phase: 'checked',
        selectedOptionId: state.selectedOptionId,
        isCorrect,
        correctCount: state.correctCount + Number(isCorrect),
      }
    }

    case 'advance':
      if (state.phase !== 'checked') return state
      if (state.index === questions.length - 1) {
        return {
          phase: 'finished',
          index: state.index,
          correctCount: state.correctCount,
        }
      }
      return {
        phase: 'answering',
        index: state.index + 1,
        correctCount: state.correctCount,
        selectedOptionId: null,
      }

    case 'restart':
      return state.phase === 'finished' ? initialTraining : state
  }
}
