import { CircleQuestionMarkIcon } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { helpOf } from './number-help'

/** A question mark next to a number's name that says what the number is, on a tap or while pointed at. */
export function NumberHelp({ id, name }: { id: string; name: string }) {
  const help = helpOf(id)
  if (!help) return null
  return (
    <Popover>
      <PopoverTrigger
        openOnHover
        delay={150}
        aria-label={`What ${name} is`}
        className="ml-1 inline-flex tappable align-[-0.15em] text-muted-foreground hover:text-foreground"
      >
        <CircleQuestionMarkIcon className="size-3.5" />
      </PopoverTrigger>
      <PopoverContent className="font-sans text-sm leading-snug">
        {name} is {help}
      </PopoverContent>
    </Popover>
  )
}
