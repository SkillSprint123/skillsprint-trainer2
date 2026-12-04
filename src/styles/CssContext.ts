import type { css } from 'goober'
import { createContext } from 'react'

export const CssContext = createContext<typeof css | null>(null)
