import { css } from 'goober'
import { useMemo, type ReactNode } from 'react'
import { CssContext } from './CssContext'
import { registerFonts } from './styles'

export function StyleScope({
  target,
  children,
}: {
  target: HTMLElement
  children: ReactNode
}) {
  const scopedCss = useMemo(() => {
    const generateCss = css.bind({ target })
    registerFonts(generateCss)
    return generateCss
  }, [target])

  return <CssContext.Provider value={scopedCss}>{children}</CssContext.Provider>
}
