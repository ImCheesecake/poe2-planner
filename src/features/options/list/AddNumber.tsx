import { useState } from 'react'
import { useBuild } from '@/build/build'
import { SearchField } from '@/components/SearchField'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { search } from '@/domain/words'
import type { Moves } from '@/engine/types'
import { changePage } from '@/stores/page'
import { changePlan } from '@/stores/plans'
import { useOtherMoves } from './columns'

/** A number of the lists' own, to sort by. Only what a row here moves can be added. */
export function AddNumber({ rows }: { rows: Moves[] }) {
  const { character, plan, names } = useBuild()
  const [typed, setTyped] = useState('')
  const [isOpen, setOpen] = useState(false)
  const others = useOtherMoves(rows)
  const matches = search(typed)
  const shown = others.filter((id) => !matches || matches(names.sayName(id))).slice(0, 60)
  const add = (id: string) => {
    changePlan(character.id, { extra: [...plan.extra, id] })
    changePage({ sortBy: id })
    setOpen(false)
    setTyped('')
  }
  return (
    <Popover open={isOpen} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button variant="outline" disabled={!others.length} />}>
        Add a number
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80">
        <p className="text-muted-foreground">
          A column for the lists only, to sort by. These are the numbers a row here changes.
        </p>
        <SearchField label="Find a number" value={typed} onChange={setTyped} />
        <ul className="max-h-72 scrolls">
          {shown.map((id) => (
            <li key={id}>
              <button
                type="button"
                className="w-full rounded-sm px-1.5 py-1 text-left hover:bg-secondary"
                onClick={() => add(id)}
              >
                {names.sayName(id)}
              </button>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  )
}
