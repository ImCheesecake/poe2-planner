import type { FocusEvent, PointerEvent, ReactNode } from 'react'
import { create } from 'zustand'
import type { Values } from '@/domain/numbers'

/** What a change would do to the table, while you point at it. */
export interface Preview {
  name: string
  diff?: Values
  /** The numbers it is measured from. */
  from: Values
  /** The tests it would replace. */
  gone: string[]
}
export interface Anchor {
  getBoundingClientRect: () => DOMRect
}
interface Pointed {
  anchor: Anchor
  side: 'left' | 'right'
  card?: ReactNode
  preview?: Preview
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
