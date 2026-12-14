import type { css, CSSAttribute } from 'goober'
import { actionButton, focusOutline, panel } from '../../styles/styles'
import { tokens } from '../../styles/tokens'

export function createTrainerScreenStyles(generate: typeof css) {
  const smallText = {
    margin: 0,
    color: tokens.colors.muted,
    fontSize: '12px',
    lineHeight: '18px',
  } satisfies CSSAttribute

  return {
    screen: generate({
      display: 'grid',
      gridTemplateColumns: 'minmax(0, 1fr)',
      gap: tokens.cardGap,
      boxSizing: 'border-box',
      width: '100%',
      containerType: 'inline-size',
      color: tokens.colors.text,
      fontFamily: `"${tokens.fontFamily}", system-ui, sans-serif`,
      '[data-trainer-standalone] &': {
        padding: '28px clamp(12px, 4vw, 30px) 26px',
        borderRadius: '28px',
        backgroundColor: tokens.colors.background,
      },
    }),
    focus: generate({ ...panel, paddingBottom: '21px', minHeight: '92px' }),
    focusTitle: generate({
      margin: '0 0 7px',
      fontSize: '15px',
      lineHeight: '23px',
      fontWeight: 600,
    }),
    focusText: generate(smallText),
    summary: generate(panel),
    title: generate({
      margin: 0,
      fontSize: '22px',
      lineHeight: '31px',
      fontWeight: 600,
    }),
    score: generate({
      ...smallText,
      color: tokens.colors.text,
      margin: '7px 0 22px',
      fontSize: '14px',
      lineHeight: '21px',
    }),
    restart: generate(actionButton),
    secondary: generate({
      ...actionButton,
      backgroundColor: tokens.colors.surface,
      color: tokens.colors.accent,
      boxShadow: `inset 0 0 0 1px ${tokens.colors.track}`,
      '&:hover:not(:disabled)': { backgroundColor: tokens.colors.selected },
    }),
    fields: generate({
      display: 'grid',
      gridTemplateColumns: 'minmax(0, 1fr) minmax(128px, 0.4fr)',
      gap: '14px',
      '& label': {
        minWidth: 0,
        display: 'grid',
        gap: '6px',
        fontSize: '13px',
        fontWeight: 600,
      },
      '& input, & select': {
        boxSizing: 'border-box',
        width: '100%',
        minHeight: '44px',
        padding: '7px 10px',
        border: `1px solid ${tokens.colors.track}`,
        borderRadius: '9px',
        backgroundColor: tokens.colors.background,
        color: tokens.colors.text,
        font: 'inherit',
        fontWeight: 400,
        '&:focus-visible': focusOutline,
      },
      [tokens.narrow]: { gridTemplateColumns: '1fr' },
    }),
    fieldError: generate({
      ...smallText,
      marginTop: '8px',
      color: tokens.colors.incorrect.text,
    }),
    setupActions: generate({
      display: 'flex',
      flexWrap: 'wrap',
      gap: '8px',
      marginTop: '18px',
      [tokens.narrow]: { alignItems: 'stretch', flexDirection: 'column' },
    }),
  }
}
