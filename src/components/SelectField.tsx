import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface Choice<T> {
  value: T
  label: string
  /** Said next to it in the list, not once picked. */
  side?: string
}
interface SelectFieldProps<T> {
  label: string
  choices: Choice<T>[]
  value: T | null
  onChange: (value: T) => void
}

export const SelectField = <T extends string | number>({
  label,
  choices,
  value,
  onChange,
}: SelectFieldProps<T>) => (
  <Select items={choices} value={value} onValueChange={(next) => next !== null && onChange(next)}>
    <SelectTrigger aria-label={label} className="min-w-0">
      <SelectValue />
    </SelectTrigger>
    <SelectContent
      alignItemWithTrigger={false}
      align="start"
      className="w-auto min-w-(--anchor-width)"
    >
      <SelectGroup>
        {choices.map((choice) => (
          <SelectItem key={choice.value} value={choice.value}>
            {choice.label}
            {choice.side && (
              <span className="ml-auto pl-4 text-sm text-muted-foreground">{choice.side}</span>
            )}
          </SelectItem>
        ))}
      </SelectGroup>
    </SelectContent>
  </Select>
)
