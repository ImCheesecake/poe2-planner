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
import { useFlipExtra } from './extra'

const MOST_SHOWN = 60

/**
 * Numbers of the lists' own, to tick: the ones you added, then the ones a row here moves. The order holds while the list is
 * open, so a number you tick stays under the pointer.
 */
export function AddNumbers({ rows }: { rows: Moves[] }) {
  const build = useBuild()
  const { extra, names } = build
  const values = valuesNow(build)
  const [typed, setTyped] = useState('')
  const [order, setOrder] = useState<string[]>([])
  const flip = useFlipExtra()
  const others = useOtherMoves(rows).filter((id) => !extra.includes(id))
  const matches = search(typed)
  const shown = order.filter((id) => !matches || matches(names.sayName(id))).slice(0, MOST_SHOWN)
  const openOrClose = (isOpen: boolean) => (isOpen ? setOrder([...extra, ...others]) : setTyped(''))
  return (
    <Popover onOpenChange={openOrClose}>
      <PopoverTrigger
        render={<Button variant="outline" disabled={!extra.length && !others.length} />}
      >
        Add numbers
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
              isChecked={extra.includes(id)}
              onFlip={() => flip(id)}
            />
          ))}
        </div>
        <PopoverClose render={<Button className="self-end" />}>Done</PopoverClose>
      </PopoverContent>
    </Popover>
  )
}
