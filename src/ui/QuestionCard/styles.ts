import type { css } from 'goober'
import { actionButton, focusOutline, panel } from '../../styles/styles'
import { tokens } from '../../styles/tokens'

const colors = tokens.colors

export function createQuestionCardStyles(
  generate: typeof css,
  progress: number,
  result: boolean | null,
  failed: boolean,
) {
  return {
    card: generate(panel),
    meta: generate({
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: '8px',
      minHeight: '30px',
      color: colors.muted,
      fontSize: '12px',
      lineHeight: '18px',
    }),
    topic: generate({
      display: 'inline-flex',
      alignItems: 'center',
      minHeight: '27px',
      padding: '0 9px',
      borderRadius: '8px',
      backgroundColor: colors.selected,
      color: colors.accent,
      fontSize: '11px',
      lineHeight: '17px',
    }),
    track: generate({
      marginTop: '20px',
      height: '6px',
      borderRadius: '3px',
      backgroundColor: colors.track,
    }),
    fill: generate({
      height: '100%',
      width: `${progress * 100}%`,
      backgroundColor: colors.accent,
    }),
    question: generate({
      margin: '24px 0',
      color: colors.text,
      fontSize: '22px',
      lineHeight: '31px',
      fontWeight: 600,
      fontOpticalSizing: 'none',
      overflowWrap: 'anywhere',
      whiteSpace: 'pre-wrap',
    }),
    selectionHint: generate({
      margin: '-12px 0 12px',
      color: colors.muted,
      fontSize: '13px',
      lineHeight: '20px',
    }),
    review: generate({
      marginBottom: '14px',
      padding: '12px 14px',
      borderRadius: '12px',
      backgroundColor: result ? colors.correct.background : colors.selected,
      color: colors.text,
      '& h3': { margin: '0 0 4px', fontSize: '15px', lineHeight: '22px' },
      '& p': {
        margin: 0,
        fontSize: '14px',
        lineHeight: '21px',
        whiteSpace: 'pre-wrap',
      },
    }),
    options: generate({
      display: 'flex',
      flexDirection: 'column',
      gap: '10px',
      margin: 0,
      padding: 0,
      minWidth: 0,
      border: 0,
    }),
    actions: generate({
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: '12px',
      marginTop: '22px',
      [tokens.narrow]: {
        flexDirection: 'column',
        alignItems: 'stretch',
      },
    }),
    feedback: generate({
      margin: 0,
      color: failed
        ? colors.incorrect.text
        : result === null
          ? colors.muted
          : result
            ? colors.correct.text
            : colors.incorrect.text,
      fontSize: '12px',
      lineHeight: '18px',
      fontWeight: result === null && !failed ? 400 : 600,
      overflowWrap: 'anywhere',
    }),
    button: generate({
      ...actionButton,
      minWidth: '176px',
      marginLeft: 'auto',
      [tokens.narrow]: { minWidth: 0, marginLeft: 0 },
    }),
    icon: generate({
      display: 'block',
      flex: '0 0 17px',
      height: '17px',
      '& > img': { display: 'block', maxWidth: 'none' },
    }),
    restart: generate({
      display: 'block',
      margin: '14px 0 0 auto',
      padding: '4px 0',
      border: 0,
      background: 'transparent',
      color: colors.accent,
      textDecoration: 'underline',
      font: 'inherit',
      fontSize: '14px',
      cursor: 'pointer',
      '&:focus-visible': focusOutline,
    }),
  }
}
