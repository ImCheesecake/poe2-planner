import type { FocusEvent, PointerEvent, ReactNode } from 'react'
import { create } from 'zustand'
export interface Anchor {
  getBoundingClientRect: () => DOMRect
}
interface Pointed {
  anchor: Anchor
  side: 'left' | 'right'
  card?: ReactNode
  /** The node of the tree it is about. */
  node?: number
}

/** The one thing the mouse or the keyboard is on. */
export const usePointed = create<{ pointed: Pointed | null }>(() => ({ pointed: null }))
export const point = (pointed: Pointed) => usePointed.setState({ pointed })
export const unpoint = () => {
  if (usePointed.getState().pointed) usePointed.setState({ pointed: null })
}

/** The handlers that show something about an element while it is pointed at. */
export function pointing(about: Omit<Pointed, 'anchor' | 'side'>, side: Pointed['side'] = 'right') {
  const show = ({ currentTarget }: PointerEvent | FocusEvent) =>
    point({ ...about, side, anchor: currentTarget })
  return { onPointerEnter: show, onFocus: show, onPointerLeave: unpoint, onBlur: unpoint }
}
