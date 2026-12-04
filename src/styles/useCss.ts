import { useContext } from 'react'
import { CssContext } from './CssContext'

export function useCss() {
  const css = useContext(CssContext)
  if (!css) throw new Error('Trainer styles require a StyleScope')
  return css
}
