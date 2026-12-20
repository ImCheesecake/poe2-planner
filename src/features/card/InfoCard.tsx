import { Tooltip } from '@base-ui/react/tooltip'
import { unpoint, usePointed } from '@/stores/pointed'
import { useCloseCard } from './useCloseCard'

const MARGIN = 8
/** A card that is taller than the window gets smaller, because you can't scroll it. */
function fitInWindow(card: HTMLElement | null) {
  if (!card) return
  const observer = new ResizeObserver(() => {
    const scale = Math.min(1, (innerHeight - 2 * MARGIN) / card.scrollHeight)
    card.style.zoom = String(scale)
  })
  observer.observe(card)
  return () => observer.disconnect()
}

/** One card for the whole page, next to what you point at. On a phone it stays at the bottom. */
export function InfoCard() {
  const pointed = usePointed((state) => state.pointed)
  useCloseCard()

  return (
    <Tooltip.Root open={!!pointed?.card} onOpenChange={(open) => !open && unpoint()}>
      <Tooltip.Portal>
        <Tooltip.Positioner
          anchor={pointed?.anchor}
          side={pointed?.side}
          sideOffset={12}
          align="start"
          alignOffset={-MARGIN}
          collisionPadding={MARGIN}
          className="pointer-events-none z-50 max-md:fixed! max-md:inset-x-2! max-md:top-auto! max-md:bottom-2! max-md:transform-none!"
        >
          <Tooltip.Popup
            ref={fitInWindow}
            className="w-[21rem] rounded-md border border-brass bg-popover text-popover-foreground shadow-[0_8px_24px_#000] max-md:w-auto"
          >
            {pointed?.card}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}
