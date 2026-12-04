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
  border: 0,
  borderRadius: '13px',
  backgroundColor: tokens.colors.accent,
  color: tokens.colors.surface,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  gap: '8px',
  minHeight: '44px',
  maxWidth: '100%',
  padding: '8px 16px',
  font: 'inherit',
  fontSize: '14px',
  lineHeight: '21px',
  fontWeight: 500,
  // Match the Figma label width with the locally bundled variable font.
  fontVariationSettings: '"opsz" 32',
  '&:focus-visible': focusOutline,
  '&:disabled': {
    opacity: tokens.disabledOpacity,
    cursor: 'default',
  },
} satisfies CSSAttribute
