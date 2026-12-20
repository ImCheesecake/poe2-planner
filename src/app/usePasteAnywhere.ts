import { useEffect, useEffectEvent } from 'react'
import { pasteCode } from '@/features/characters/add-character'
import { looksLikeItem, usePasteItem } from '@/features/gear/useItemTests'

function useOnPaste(onPaste: (text: string, event: ClipboardEvent) => boolean) {
  const handle = useEffectEvent((event: ClipboardEvent) => {
    const text = event.clipboardData?.getData('text') ?? ''
    if (!event.defaultPrevented && text.trim() && onPaste(text, event)) event.preventDefault()
  })
  useEffect(() => {
    document.addEventListener('paste', handle)
    return () => document.removeEventListener('paste', handle)
  }, [])
}

/** A PoB code opens the character, wherever you paste it. In the box for codes anything counts as one. */
export const usePasteCodes = () =>
  useOnPaste((text, { target }) =>
    pasteCode(text, target instanceof HTMLElement && target.matches('[data-code]'))
  )

/** An item from the game goes on, wherever you paste it. */
export function usePasteItems() {
  const pasteItem = usePasteItem()
  useOnPaste((text) => {
    if (!looksLikeItem(text)) return false
    void pasteItem(text)
    return true
  })
}
