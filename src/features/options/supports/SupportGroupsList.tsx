import { GemPicture } from '@/components/Sprite'
import { saySituation } from '@/domain/situations'
import type { Socket } from '@/domain/sockets'
import { search, sayShortage, sentences } from '@/domain/words'
import type { Moves, Support } from '@/engine/types'
import { TextCard } from '@/features/card/Card'
import { tierOf } from '@/features/skills/SupportCard'
import { usePage } from '@/stores/page'
import { useOrder, useReach } from '../list/columns'
import type { ListView } from '../list/list'
import { FoldedGroup, OptionGroup } from '../list/OptionGroup'
import { ListNote, NothingFound } from '../list/OptionList'
import { OptionRow } from '../list/OptionRow'
import { groupSupports, isListed, movesOfSupport } from './group-supports'
import { usePutSupport } from './usePutSupport'

const textOf = ({ lines }: Support) => lines.join('. ').replace(/\s*\n\s*/g, ' ')
/** One that moves nothing by itself only takes yours away: its columns say so, and the rest would be what yours does. */
const inColumns = ({ diff = {} }: Support, columns: string[]): Moves => ({
  diff: Object.fromEntries(columns.filter((id) => id in diff).map((id) => [id, diff[id]!])),
})
const listed = (names: string[]) => names.map(saySituation).join(' and ')

interface SupportGroupsListProps {
  skill: string
  sockets: Socket[]
  open: Socket
  typed: string
  supports: Support[]
  view: ListView
}
/** Every other support that fits in the open socket. */
export function SupportGroupsList(props: SupportGroupsListProps) {
  const { skill, sockets, open, typed, supports, view } = props
  const tier = usePage((page) => page.tier)
  const lineage = usePage((page) => page.lineage)
  const reach = useReach(view)
  const order = useOrder(view)
  const ownId = open.own?.id
  const matches = search(typed)
  const fitting = supports.filter(
    (support) =>
      (support.id === ownId || !support.on) &&
      (!matches || matches(`${support.name}\n${textOf(support)}`))
  )
  const allowed = fitting.filter(isListed(ownId, tier, lineage))
  const higher = fitting.length - allowed.length
  const { counting, other, unread, rest } = groupSupports(allowed, open, reach)
  const upTo = `Up to tier ${tier}${lineage ? ' and Lineage' : ''}`
  const isEmpty = !counting.length && !other.length && !unread.length
  const sorted = (list: Support[]) =>
    list
      .map((support) => ({ support, ...movesOfSupport(support), name: support.name }))
      .toSorted(order)
      .map(({ support }) => support)
  const rowsOf = (list: Support[], movesOf = movesOfSupport) =>
    list.map((support) => (
      <SupportRow
        key={support.id}
        {...{ skill, sockets, open, support }}
        moves={movesOf(support)}
      />
    ))
  const alone = (list: Support[]) => rowsOf(list, (support) => inColumns(support, view.columns))

  return (
    <>
      <OptionGroup title={upTo}>{rowsOf(sorted(counting))}</OptionGroup>
      <FoldedGroup
        title={counting.length ? 'Change other numbers' : upTo}
        what="support"
        isOpen={!!typed || !counting.length}
      >
        {rowsOf(sorted(other))}
      </FoldedGroup>
      <OptionGroup title="PoB2 has no number for what these do" note="Read what they say.">
        {alone(unread)}
      </OptionGroup>
      <FoldedGroup
        title={`Change no number PoB2 counts for ${skill}`}
        what="support"
        isOpen={!!typed || isEmpty}
      >
        {alone(rest)}
      </FoldedGroup>
      {typed && isEmpty && !rest.length && <NothingFound typed={typed} />}
      {higher > 0 && (
        <ListNote>
          {higher} more {typed ? 'match, but are' : 'are'} above tier {tier}
          {!lineage && ' or Lineage supports'}.
        </ListNote>
      )}
    </>
  )
}

/** When it counts, and what PoB2 can't count, in the game's own words. */
function notesOf({ waits, when, unread = [] }: Support) {
  const wait = waits?.[0]
  return [
    ...(wait ? [`Counts only with ${saySituation(wait.name)}. Testing it switches that on.`] : []),
    ...(when ? [`Counts only with ${listed(when)}, which is on in these numbers.`] : []),
    ...unread.map((line) => `PoB2 doesn't count: "${line}"`),
  ]
}

interface SupportRowProps {
  skill: string
  sockets: Socket[]
  open: Socket
  support: Support
  moves: Moves
}
/** Yours is the first row of the list, with its numbers, as the start the others differ from. */
export function YourSupport({
  skill,
  sockets,
  open,
  supports,
}: Omit<SupportRowProps, 'support' | 'moves'> & { supports: Support[] }) {
  const yours = supports.find(({ id }) => id === open.own?.id)
  return (
    yours && (
      <OptionGroup>
        <SupportRow {...{ skill, sockets, open }} support={yours} moves={movesOfSupport(yours)} />
      </OptionGroup>
    )
  )
}

function SupportRow({ skill, sockets, open, support, moves }: SupportRowProps) {
  const { put, takeOut } = usePutSupport(skill, open)
  const { id, name, clash, short = [] } = support
  const isYours = id === open.own?.id
  const isTested = !isYours && id === open.gem?.id
  // Two of a kind can't be on one skill, so it goes where the other one is.
  const socket = sockets.find(({ gem }) => clash && gem?.name === clash) ?? open
  const pick = isTested ? takeOut : () => put(socket, support)
  return (
    <OptionRow
      name={name}
      picture={<GemPicture name={name} className="size-8.5" />}
      moves={moves}
      state={isTested ? 'tested' : isYours ? 'yours' : undefined}
      side={isTested ? 'Testing' : isYours ? 'Yours, now' : tierOf(support)}
      warn={sentences([
        clash && `Takes the place of ${clash}, the two can't be on one skill.`,
        short.length > 0 && `${sayShortage(short)}.`,
      ])}
      notes={notesOf(support)}
      card={<TextCard look="gem" name={name} about={tierOf(support)} lines={support.lines} />}
      onPick={isYours ? (open.test ? takeOut : undefined) : pick}
    />
  )
}
