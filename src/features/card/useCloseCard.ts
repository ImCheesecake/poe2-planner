import { useEffect } from 'react'
import { unpoint, usePointed } from '@/stores/pointed'

const isKeyboardFocused = () => {
  const anchor = usePointed.getState().pointed?.anchor
  return anchor instanceof Element && anchor.matches(':focus-visible')
}

/** The card goes away on Escape, on a click outside the tree, and when the page scrolls under the mouse. */
export function useCloseCard() {
  useEffect(() => {
    const onPointerDown = ({ target }: PointerEvent) => {
      if (!(target instanceof HTMLCanvasElement)) unpoint()
    }
    const onKeyDown = ({ key }: KeyboardEvent) => {
      if (key === 'Escape') unpoint()
    }
    const onScroll = ({ target }: Event) => {
      if (target === document && !isKeyboardFocused()) unpoint()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    addEventListener('scroll', onScroll, { passive: true, capture: true })
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      removeEventListener('scroll', onScroll, { capture: true })
    }
  }, [])
}
