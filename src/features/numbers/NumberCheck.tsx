import { useBuild } from '@/build/build'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { writeValue } from '@/domain/numbers'

interface NumberCheckProps {
  id: string
  name: string
  value?: number
  isChecked: boolean
  onFlip: () => void
}
/** A number to tick, with its value now. */
export function NumberCheck({ id, name, value, isChecked, onFlip }: NumberCheckProps) {
  const { names } = useBuild()
  const info = names.infoOf(id)
  return (
    <Label className="gap-2.5 py-0.5 font-normal">
      <Checkbox checked={isChecked} onCheckedChange={onFlip} />
      <span className="flex-1">{name}</span>
      <span className="text-muted-foreground tabular-nums">
        {info && value !== undefined && writeValue(info, value)}
      </span>
    </Label>
  )
}
