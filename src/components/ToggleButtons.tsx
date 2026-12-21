import type { ReactNode } from 'react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

interface ToggleButtonsProps<T extends string> {
  label: string
  choices: { value: T; label: ReactNode; title?: string; className?: string; disabled?: boolean }[]
  value: T | null
  onChange: (value: T) => void
  size?: 'default' | 'lg'
  className?: string
}
/** One of a few. The one that is on stays on when you click it again. */
export const ToggleButtons = <T extends string>({
  label,
  choices,
  value,
  onChange,
  size,
  className,
}: ToggleButtonsProps<T>) => (
  <ToggleGroup
    aria-label={label}
    variant="outline"
    spacing={1.5}
    size={size}
    className={className}
    value={value === null ? [] : [value]}
    onValueChange={([next]) => next && onChange(next as T)}
  >
    {choices.map((choice) => (
      <ToggleGroupItem
        key={choice.value}
        value={choice.value}
        title={choice.title}
        className={choice.className}
        disabled={choice.disabled}
      >
        {choice.label}
      </ToggleGroupItem>
    ))}
  </ToggleGroup>
)
