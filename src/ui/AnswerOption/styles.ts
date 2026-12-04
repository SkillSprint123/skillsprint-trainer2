import type { css } from 'goober'
import { focusOutline } from '../../styles/styles'
import { tokens } from '../../styles/tokens'

export type OptionTone = 'neutral' | 'selected' | 'correct' | 'incorrect'

const colors = tokens.colors
const tones = {
  neutral: { background: colors.background, border: 'transparent' },
  selected: { background: colors.selected, border: colors.accent },
  correct: colors.correct,
  incorrect: colors.incorrect,
}

export function createAnswerOptionStyles(
  generate: typeof css,
  tone: OptionTone,
) {
  const { background, border } = tones[tone]
  return {
    row: generate({
      position: 'relative',
      display: 'flex',
      alignItems: 'center',
      gap: '13px',
      boxSizing: 'border-box',
      minHeight: '57px',
      padding: '15px',
      borderRadius: '14px',
      backgroundColor: background,
      boxShadow: `inset 0 0 0 1px ${border}`,
      cursor: 'pointer',
      fontSize: '14px',
      lineHeight: '21px',
      overflowWrap: 'anywhere',
      '&:has(:focus-visible)': focusOutline,
      '&:has(:disabled)': { cursor: 'default' },
    }),
    input: generate({
      position: 'absolute',
      width: '1px',
      height: '1px',
      margin: 0,
      clipPath: 'inset(50%)',
    }),
    letter: generate({
      display: 'grid',
      placeItems: 'center',
      flex: '0 0 27px',
      height: '27px',
      borderRadius: '8px',
      backgroundColor: colors.surface,
      color: colors.muted,
      fontSize: '11px',
      lineHeight: '17px',
    }),
  }
}
