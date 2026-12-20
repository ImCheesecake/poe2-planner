import { cn } from 'cn'
import gems from '@/pictures/gems.webp'
import { gemSprite } from '@/domain/pictures'

interface SpriteProps {
  sheet: string
  place: { backgroundPosition: string; backgroundSize: string }
  className?: string
}
/** A round picture from a sheet, in the size of its classes. */
export const Sprite = ({ sheet, place, className }: SpriteProps) => (
  <span
    aria-hidden
    className={cn('block shrink-0 rounded-full', className)}
    style={{ backgroundImage: `url("${sheet}")`, ...place }}
  />
)

export function GemPicture({ name, className }: { name: string; className?: string }) {
  const place = gemSprite(name)
  return place && <Sprite sheet={gems} place={place} className={className} />
}
