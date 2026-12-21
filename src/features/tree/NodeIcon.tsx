import { Sprite } from '@/components/Sprite'
import { spriteOf } from '@/domain/pictures'
import iconSheet from '@/pictures/tree-icons.webp'
import { useIconSheet } from './pictures'
import { useTree } from './tree-context'

/** A node's picture for a list: its place on the sheet of tree icons. */
export function NodeIcon({ id, className }: { id: number; className: string }) {
  const { state } = useTree()
  const sheet = useIconSheet()
  const node = state?.model.nodes.get(id)
  const rect = node && state?.model.icons[node.icon]
  if (!rect || !sheet) return null
  const place = spriteOf(rect, [sheet.naturalWidth, sheet.naturalHeight])
  return (
    <Sprite sheet={iconSheet} place={place} className={`ring-[1.5px] ring-brass ${className}`} />
  )
}
