import type { css, CSSAttribute } from 'goober'
import cyrillic from '../assets/InterVariable-cyrillic.woff2'
import latin from '../assets/InterVariable-latin.woff2'
import { tokens } from './tokens'

export function registerFonts(scopedCss: typeof css) {
  const fonts = [
    { src: latin, unicodeRange: 'U+0000-024F,U+1E00-1EFF,U+2000-206F' },
    { src: cyrillic, unicodeRange: 'U+0400-052F' },
  ]

  for (const { src, unicodeRange } of fonts) {
    scopedCss({
      '@font-face': {
        fontFamily: tokens.fontFamily,
        fontStyle: 'normal',
        fontWeight: '100 900',
        fontDisplay: 'swap',
        src: `url("${src}") format("woff2")`,
        unicodeRange,
      },
    })
  }
}

export const panel = {
  boxSizing: 'border-box',
  padding: tokens.cardPadding,
  borderRadius: tokens.cardRadius,
  backgroundColor: tokens.colors.surface,
  [tokens.narrow]: { padding: '16px' },
} satisfies CSSAttribute

export const focusOutline = {
  outline: `2px solid ${tokens.colors.accent}`,
  outlineOffset: '2px',
} satisfies CSSAttribute

export const actionButton = {
  appearance: 'none',
  boxSizing: 'border-box',
  border: '1px solid transparent',
  borderRadius: '10px',
  backgroundColor: tokens.colors.accent,
  color: tokens.colors.surface,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  gap: '9px',
  minHeight: '44px',
  maxWidth: '100%',
  padding: '8px 16px',
  font: 'inherit',
  fontSize: '14px',
  lineHeight: '21px',
  fontWeight: 600,
  textAlign: 'center',
  transition: 'background-color 140ms ease, border-color 140ms ease',
  '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
  '&:hover:not(:disabled)': { backgroundColor: tokens.colors.accentHover },
  '&:active:not(:disabled)': { backgroundColor: '#1e4f82' },
  '&:focus-visible': focusOutline,
  '&:disabled': {
    backgroundColor: tokens.colors.track,
    color: '#526479',
    cursor: 'default',
  },
} satisfies CSSAttribute

export const secondaryButton = {
  ...actionButton,
  backgroundColor: tokens.colors.surface,
  color: tokens.colors.accentHover,
  borderColor: tokens.colors.controlBorder,
  '&:hover:not(:disabled)': {
    backgroundColor: tokens.colors.selected,
    borderColor: '#a8bed6',
  },
  '&:active:not(:disabled)': { backgroundColor: '#ddeafb' },
} satisfies CSSAttribute
