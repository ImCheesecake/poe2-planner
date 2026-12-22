import { useLooseItem } from '@/build/answers'
import { ToggleButtons } from '@/components/ToggleButtons'
import { labelOfSlot } from '@/domain/game'

interface InsteadOfProps {
  slot: string
  text: string
  onChange: (slot: string) => void
}
/** Which of your items it replaces, when it fits more than one slot. */
export function InsteadOf({ slot, text, onChange }: InsteadOfProps) {
  const choices = useLooseItem({ text }).data?.choices ?? []
  if (choices.length < 2 || !choices.some(({ worn }) => worn)) return null
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pb-2">
      <span className="text-sm text-muted-foreground">Instead of</span>
      <ToggleButtons
        label="Instead of"
        className="flex-wrap"
        value={slot}
        onChange={onChange}
        choices={choices.map((choice) => ({
          value: choice.slot,
          label: choice.worn ?? `${labelOfSlot(choice.slot) ?? choice.slot}, empty`,
        }))}
      />
    </div>
  )
}
