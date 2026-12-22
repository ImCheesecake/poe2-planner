import { useState } from 'react'
import { useAnswers } from '@/build/answers'
import { Button } from '@/components/ui/button'
import { colourOf, POINTS } from '@/domain/game'
import { count } from '@/domain/words'
import { DamageOf } from '@/features/options/list/DamageOf'
import { ListNote } from '@/features/options/list/OptionList'
import { usePage } from '@/stores/page'
import { lineMatches, nearestOf, SOCKETS, type Near } from '../find-nodes'
import { useTree } from '../tree-context'
import { FoundNode } from './FoundNode'
import { LineList, useOwnLines } from './OwnLines'

const AT_ONCE = 10
const pagesOf = (nodes: Near[]) =>
  Array.from({ length: Math.ceil(nodes.length / AT_ONCE) }, (_, page) =>
    nodes.slice(page * AT_ONCE, (page + 1) * AT_ONCE)
  )

/** What you have of what you look for, then the notables with more of it, nearest first: a distance, not a verdict. */
export function NodesFound() {
  const { state } = useTree()
  const find = usePage((page) => page.find)
  const theme = usePage((page) => page.theme)
  const spend = usePage((page) => page.spend)
  const [pages, setPages] = useState(1)
  const own = useOwnLines()
  const nodes = state?.hits ? nearestOf(state.hits, state.standings, state.reach) : []
  const shown = pagesOf(nodes).slice(0, pages)
  const colour = colourOf(spend)
  const measured = useAnswers(
    'nodes',
    shown.map((page) => ({
      ids: page.map(({ node }) => node.id),
      ...(colour && { colour }),
    }))
  )
  const worth = new Map(
    measured.flatMap((page) => page?.nodes ?? []).map((node) => [node.id, node])
  )
  const matches = lineMatches({ find, theme }) ?? (() => false)
  const lines = own.flatMap((group) => group.lines).filter(({ text }) => matches(text))
  const left = nodes.length - shown.flat().length
  const what = theme === SOCKETS ? 'socket' : 'notable'
  return (
    <>
      {lines.length > 0 && (
        <section className="pt-2">
          <h3 className="text-lg">You have</h3>
          <LineList lines={lines} />
        </section>
      )}
      <section className="pt-3">
        <h3 className="pb-1 text-lg">
          {nodes.length
            ? `${count(nodes.length, what)} you don't have`
            : 'Nothing more on the tree'}{' '}
          {nodes.length > 0 && (
            <span className="font-sans text-sm text-muted-foreground">
              nearest first. The numbers include the way there.
            </span>
          )}
        </h3>
        {nodes.length > 0 && <DamageOf />}
        <ul>
          {shown.flat().map((near) => (
            <li key={near.node.id}>
              <FoundNode {...near} worth={worth.get(near.node.id)} point={POINTS[spend].one} />
            </li>
          ))}
        </ul>
        {left > 0 && (
          <Button variant="outline" className="mt-2" onClick={() => setPages(pages + 1)}>
            Show {Math.min(left, AT_ONCE)} more of {left}
          </Button>
        )}
        {theme !== SOCKETS && nodes.length > 0 && (
          <ListNote>The small nodes that say it are lit on the tree too.</ListNote>
        )}
      </section>
    </>
  )
}
