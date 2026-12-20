import { ItemImage } from '@/components/ItemImage'
import { itemPicture } from '@/domain/pictures'

/** The picture in front of a row, or a mark when there is none. */
export function ItemFace({ name, base = '', mark }: { name: string; base?: string; mark: string }) {
  const picture = itemPicture(name, base)
  if (picture) return <ItemImage picture={picture} className="max-h-11.5 w-9" />
  return (
    <span aria-hidden className="text-muted-foreground">
      {mark}
    </span>
  )
}
