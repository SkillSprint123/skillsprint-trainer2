import type { css } from 'goober'
import { focusOutline } from '../../styles/styles'
import { tokens } from '../../styles/tokens'

export type OptionTone =
  'neutral' | 'selected' | 'correct' | 'incorrect' | 'missed'

const colors = tokens.colors
const tones = {
  neutral: { background: colors.background, border: colors.controlBorder },
  selected: { background: colors.selected, border: '#a1bddc' },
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
      gap: '12px',
      boxSizing: 'border-box',
      minHeight: '56px',
      padding: '13px 14px',
      borderRadius: '12px',
      backgroundColor: background,
      border: `1px solid ${border}`,
      '@media (hover: hover)': {
        '&:has(input:enabled):hover': {
          backgroundColor: colors.selected,
          borderColor: '#a1bddc',
        },
      },
      cursor: 'pointer',
      fontSize: '14px',
      lineHeight: '21px',
      overflowWrap: 'anywhere',
      '&:has(input:focus-visible)': focusOutline,
      '&:has(input:disabled)': { cursor: 'default' },
      '& input:checked + [aria-hidden]': {
        backgroundColor: colors.accent,
        borderColor: colors.accent,
        color: colors.surface,
        '@media (forced-colors: active)': {
          backgroundColor: 'Highlight',
          borderColor: 'Highlight',
          color: 'HighlightText',
        },
      },
      '& input[type="checkbox"]:checked + span::after': {
        visibility: 'visible',
      },
    }),
    input: generate({
      position: 'absolute',
      width: '1px',
      height: '1px',
      margin: 0,
      clipPath: 'inset(50%)',
    }),
    checkbox: generate({
      display: 'grid',
      placeItems: 'center',
      boxSizing: 'border-box',
      flex: '0 0 19px',
      height: '19px',
      marginTop: '1px',
      border: `1px solid ${colors.indicatorBorder}`,
      borderRadius: '5px',
      backgroundColor: colors.surface,
      '@media (forced-colors: active)': {
        forcedColorAdjust: 'none',
        backgroundColor: 'Canvas',
        borderColor: 'CanvasText',
      },
      '&::after': {
        content: '""',
        width: '5px',
        height: '9px',
        border: 'solid currentColor',
        borderWidth: '0 2px 2px 0',
        transform: 'translateY(-1px) rotate(45deg)',
        visibility: 'hidden',
      },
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
      boxSizing: 'border-box',
      flex: '0 0 25px',
      height: '25px',
      border: `1px solid ${colors.controlBorder}`,
      borderRadius: '7px',
      backgroundColor: colors.surface,
      color: colors.muted,
      fontSize: '11px',
      fontWeight: 600,
      lineHeight: '17px',
    }),
  }
}
