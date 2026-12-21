import { useState } from 'react'
import { valuesNow } from '@/build/answers'
import { useBuild } from '@/build/build'
import { SearchField } from '@/components/SearchField'
import { Button } from '@/components/ui/button'
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { search } from '@/domain/words'
import type { Moves } from '@/engine/types'
import { NumberCheck } from '@/features/numbers/NumberCheck'
import { useOtherMoves } from './columns'
import { useFlipColumn } from './flip-column'
import { useShownColumns } from './list'

const MOST_SHOWN = 60

/**
 * Which numbers the list has a column for: the ones it has, then the others a row here moves, the one most rows move first.
 * The order holds while it is open, so a number you tick stays under the pointer.
 */
export function ChooseColumns({ rows }: { rows: Moves[] }) {
  const build = useBuild()
  const { names } = build
  const { columns } = useShownColumns()
  const values = valuesNow(build)
  const [typed, setTyped] = useState('')
  const [order, setOrder] = useState<string[]>([])
  const flip = useFlipColumn()
  const others = useOtherMoves(rows)
  const matches = search(typed)
  const shown = order.filter((id) => !matches || matches(names.sayName(id))).slice(0, MOST_SHOWN)
  const openOrClose = (isOpen: boolean) =>
    isOpen ? setOrder([...columns, ...others]) : setTyped('')
  return (
    <Popover onOpenChange={openOrClose}>
      <PopoverTrigger
        render={<Button variant="outline" disabled={!columns.length && !others.length} />}
      >
        Columns
      </PopoverTrigger>
      <PopoverContent align="end" className="w-90">
        <SearchField label="Find a number" value={typed} onChange={setTyped} />
        <div className="max-h-72 scrolls">
          {shown.map((id) => (
            <NumberCheck
              key={id}
              id={id}
              name={names.sayName(id)}
              value={values[id]}
              isChecked={columns.includes(id)}
              onFlip={() => flip(id, columns.includes(id))}
            />
          ))}
        </div>
        <PopoverClose render={<Button className="self-end" />}>Done</PopoverClose>
      </PopoverContent>
    </Popover>
  )
}
