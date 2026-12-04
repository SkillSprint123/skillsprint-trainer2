import type { css, CSSAttribute } from 'goober'
import { actionButton, panel } from '../../styles/styles'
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
  }
}
