import { useMemo } from 'react'
import { useBuild } from '@/build/build'
import { GemPicture } from '@/components/Sprite'
import { saySituation } from '@/domain/situations'
import type { Socket } from '@/domain/sockets'
import { differencesOf } from '@/domain/stats'
import { search } from '@/domain/words'
import type { Support } from '@/engine/types'
import { TextCard } from '@/features/card/Card'
import { tierOf } from '@/features/skills/SupportCard'
import { usePage } from '@/stores/page'
import { FoldedGroup, OptionGroup } from '../list/OptionGroup'
import { ListNote, NothingFound } from '../list/OptionList'
import { OptionRow } from '../list/OptionRow'
import { groupSupports } from './group-supports'
import { sayNothing } from './SocketButtons'
import { usePutSupport } from './usePutSupport'

const textOf = ({ lines }: Support) => lines.join('. ').replace(/\s*\n\s*/g, ' ')

interface SupportGroupsListProps {
  skill: string
  sockets: Socket[]
  open: Socket
  typed: string
  supports: Support[]
}
/** Every support that fits in the open socket, what helps first. */
export function SupportGroupsList(props: SupportGroupsListProps) {
  const { skill, sockets, open, typed, supports } = props
  const { main } = useBuild()
  const tier = usePage((page) => page.tier)
  const lineage = usePage((page) => page.lineage)
  const ownId = open.own?.id
  const { groups, higher } = useMemo(() => {
    const matches = search(typed)
    const fitting = supports.filter(
      (support) =>
        (support.id === ownId || !support.on) &&
        (!matches || matches(`${support.name}\n${textOf(support)}`))
    )
    const allowed = fitting.filter(
      (support) =>
        support.id === ownId || (support.lineage ? lineage : (support.tier ?? Infinity) <= tier)
    )
    return { groups: groupSupports(allowed, open), higher: fitting.length - allowed.length }
  }, [supports, typed, tier, lineage, ownId, open])
  const { counting, waiting, unread, other, rest } = groups
  const isEmpty = !counting.length && !waiting.length && !unread.length && !other.length
  const rowsOf = (list: Support[]) =>
    list.map((support) => <SupportRow key={support.id} {...{ skill, sockets, open, support }} />)

  return (
    <>
      <OptionGroup
        title={open.own ? `Instead of ${open.own.name}` : 'In the empty socket'}
        note={open.own && 'Adds is what a support does by itself. Difference is after the swap.'}
      >
        {rowsOf(counting)}
      </OptionGroup>
      <OptionGroup title="Need a situation" note="It counts while you test one.">
        {rowsOf(waiting)}
      </OptionGroup>
      <OptionGroup title="Damage PoB2 can't count" note="Read what they say.">
        {rowsOf(unread)}
      </OptionGroup>
      <OptionGroup title="Change another number">{rowsOf(other)}</OptionGroup>
      <FoldedGroup title={sayNothing(skill, main)} what="support" isOpen={!!typed || isEmpty}>
        {rowsOf(rest)}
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

interface SupportRowProps {
  skill: string
  sockets: Socket[]
  open: Socket
  support: Support
}
function SupportRow({ skill, sockets, open, support }: SupportRowProps) {
  const { put, takeOut } = usePutSupport(skill, open)
  const { id, name, clash, waits, gives, diff } = support
  const isYours = id === open.own?.id
  const isTested = !isYours && id === open.gem?.id
  // One that waits for something is worth what it gives when that is there.
  const wait = waits?.[0]
  // Two of a kind can't be on one skill, so it goes where the other one is.
  const socket = sockets.find(({ gem }) => clash && gem?.name === clash) ?? open
  const pick = isTested ? takeOut : () => put(socket, support)
  return (
    <OptionRow
      name={name}
      picture={<GemPicture name={name} className="size-8.5" />}
      diff={wait ? wait.diff : diff}
      adds={wait ? { damage: wait.gives ?? wait.damage } : gives}
      state={isTested ? 'tested' : isYours ? 'yours' : undefined}
      side={isTested ? 'Testing' : isYours ? 'Yours' : tierOf(support)}
      warn={warningFor(support)}
      text={textOf(support)}
      card={<TextCard look="gem" name={name} about={tierOf(support)} lines={support.lines} />}
      onPick={isYours ? (open.test ? takeOut : undefined) : pick}
    />
  )
}
function warningFor({ clash, waits, misses, gives }: Support) {
  if (clash) return `Takes the place of ${clash}, the two can't be on one skill.`
  if (waits?.[0]) return `With ${saySituation(waits[0].name)}.`
  return misses && differencesOf(gives).length ? 'PoB2 leaves out part of it.' : ''
}
