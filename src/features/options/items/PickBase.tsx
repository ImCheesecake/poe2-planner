import { useState } from 'react'
import { useAnswer } from '@/build/answers'
import { NameAndNote } from '@/components/NameAndNote'
import type { Test } from '@/domain/tests'
import { search } from '@/domain/words'
import type { Blank } from '@/engine/item-answers'
import { select } from '@/stores/page'
import { ListNote, Measuring, NothingFound, OptionSearch } from '../list/OptionList'

const sayBase = ({ level, text }: Blank) =>
  [text?.replace(/\n/g, ', '), level > 0 && `Level ${level}`].filter(Boolean).join('. ')

/** An empty slot starts from a base, because that decides what can roll. */
export function PickBase({ slot, others }: { slot: string; others: Test[] }) {
  const [typed, setTyped] = useState('')
  const { data, error } = useAnswer('blanks', { slot }, { tests: others })
  if (!data) return <Measuring>{error?.message ?? 'Looking for bases.'}</Measuring>
  if (!data.blanks.length) return <ListNote>Nothing fits here with what you wear.</ListNote>
  const matches = search(typed)
  const found = data.blanks.filter(
    (blank) => !matches || matches(`${blank.name}\n${sayBase(blank)}`)
  )
  return (
    <>
      <ListNote>
        Pick the base you have, or paste one from the game, to see what to roll on it.
      </ListNote>
      <OptionSearch label="Find a base" value={typed} onChange={setTyped} />
      <ul className="grid gap-x-4 @2xl:grid-cols-2">
        {found.map((blank) => (
          <li key={blank.raw} className="border-b border-border/50">
            <button
              type="button"
              className="flex min-h-11 w-full flex-col justify-center gap-1 rounded-md px-1.5 py-1.5 text-left hover:bg-secondary"
              onClick={() => select({ kind: 'item', slot, tab: 'rolls', base: blank.raw })}
            >
              <NameAndNote name={blank.name} note={sayBase(blank)} />
            </button>
          </li>
        ))}
      </ul>
      {!found.length && <NothingFound typed={typed} />}
    </>
  )
}
