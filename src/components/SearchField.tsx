import { SearchIcon, XIcon } from 'lucide-react'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'

interface SearchFieldProps {
  label: string
  hint?: string
  value: string
  onChange: (value: string) => void
  className?: string
}
export const SearchField = ({
  label,
  hint = label,
  value,
  onChange,
  className,
}: SearchFieldProps) => (
  <InputGroup className={className}>
    <InputGroupAddon>
      <SearchIcon />
    </InputGroupAddon>
    <InputGroupInput
      aria-label={label}
      placeholder={hint}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
    {value && (
      <InputGroupAddon align="inline-end">
        <InputGroupButton size="icon-xs" aria-label="Clear the search" onClick={() => onChange('')}>
          <XIcon />
        </InputGroupButton>
      </InputGroupAddon>
    )}
  </InputGroup>
)
