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
    <SelectTrigger aria-label={label}>
      <SelectValue />
    </SelectTrigger>
    <SelectContent alignItemWithTrigger={false} align="start">
      <SelectGroup>
        {choices.map((choice) => (
          <SelectItem key={choice.value} value={choice.value}>
            {choice.label}
          </SelectItem>
        ))}
      </SelectGroup>
    </SelectContent>
  </Select>
)
