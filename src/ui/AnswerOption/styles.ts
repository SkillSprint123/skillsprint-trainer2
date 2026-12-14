import type { css } from 'goober'
import { focusOutline } from '../../styles/styles'
import { tokens } from '../../styles/tokens'

export type OptionTone =
  'neutral' | 'selected' | 'correct' | 'incorrect' | 'missed'

const colors = tokens.colors
const tones = {
  neutral: { background: colors.background, border: 'transparent' },
  selected: { background: colors.selected, border: colors.accent },
  correct: colors.correct,
  incorrect: colors.incorrect,
  missed: { background: '#fff5e0', border: '#dfbd73' },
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
      alignItems: 'flex-start',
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
    checkbox: generate({
      flex: '0 0 18px',
      width: '18px',
      height: '18px',
      margin: '3px 0 0',
      accentColor: colors.accent,
      cursor: 'inherit',
    }),
    content: generate({
      minWidth: 0,
      alignSelf: 'center',
      display: 'grid',
      gap: '5px',
    }),
    text: generate({ whiteSpace: 'pre-wrap' }),
    review: generate({
      display: 'grid',
      gap: '1px',
      fontSize: '13px',
      lineHeight: '19px',
      whiteSpace: 'pre-wrap',
      '& strong': {
        fontWeight: 650,
        color:
          tone === 'missed'
            ? '#805421'
            : tone === 'incorrect'
              ? colors.incorrect.text
              : tone === 'correct'
                ? colors.correct.text
                : colors.muted,
      },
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
