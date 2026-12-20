import { cn } from 'cn'
import type { CSSProperties } from 'react'
import type { ItemPicture } from '@/domain/pictures'

interface ItemImageProps {
  picture: ItemPicture
  className?: string
  style?: CSSProperties & Record<`--${string}`, number>
}
export const ItemImage = ({ picture, className, style }: ItemImageProps) => (
  <img
    src={picture.src}
    width={picture.width}
    height={picture.height}
    alt=""
    loading="lazy"
    style={style}
    className={cn('object-contain', className)}
  />
)
