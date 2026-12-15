import type { css } from 'goober'
import { focusOutline, secondaryButton } from '../../styles/styles'
import { tokens } from '../../styles/tokens'

const colors = tokens.colors

export function createReviewMaterialsStyles(generate: typeof css) {
  return {
    materials: generate({
      display: 'grid',
      gap: '8px',
      marginTop: '18px',
    }),
    heading: generate({
      margin: 0,
      fontSize: '15px',
      lineHeight: '22px',
      fontWeight: 650,
    }),
    hint: generate({
      margin: 0,
      color: '#526479',
      fontSize: '12px',
      lineHeight: '18px',
    }),
    links: generate({
      listStyle: 'none',
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 185px), 1fr))',
      gap: '8px',
      padding: 0,
      margin: 0,
      '& a': {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '10px',
        minHeight: '44px',
        padding: '7px 10px',
        border: `1px solid ${colors.track}`,
        borderRadius: '9px',
        backgroundColor: colors.background,
        color: '#235789',
        textDecoration: 'none',
        overflowWrap: 'anywhere',
        fontSize: '13px',
        fontWeight: 600,
        '&:hover': { borderColor: colors.accent },
        '&:focus-visible': focusOutline,
        '& small': {
          display: 'block',
          fontSize: '11px',
          fontWeight: 500,
          color: '#526479',
        },
      },
    }),
    plan: generate({
      display: 'flex',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: '8px 12px',
      marginTop: '4px',
      padding: '10px 12px',
      borderRadius: '11px',
      backgroundColor: colors.selected,
    }),
    topic: generate({
      display: 'grid',
      flex: '1 1 152px',
      minWidth: 0,
      gap: '2px',
      fontSize: '14px',
      lineHeight: '21px',
      overflowWrap: 'anywhere',
    }),
    save: generate({
      ...secondaryButton,
      padding: '7px 10px',
      border: '1px solid #aac2dc',
      borderRadius: '8px',
      color: '#235789',
      backgroundColor: colors.surface,
      '&:hover:not([aria-disabled="true"])': {
        backgroundColor: colors.selected,
        borderColor: colors.accent,
      },
      '&[aria-disabled="true"]': { backgroundColor: colors.surface },
      '&[aria-busy="true"]': { cursor: 'wait', opacity: 0.75 },
      '&[data-saved="true"]': {
        color: colors.correct.text,
        borderColor: '#b7d8c8',
        cursor: 'default',
      },
      [tokens.narrow]: { width: '100%' },
    }),
    status: generate({
      position: 'absolute',
      width: '1px',
      height: '1px',
      overflow: 'hidden',
      clipPath: 'inset(50%)',
    }),
    error: generate({
      flexBasis: '100%',
      margin: 0,
      fontSize: '13px',
      color: colors.incorrect.text,
    }),
  }
}
