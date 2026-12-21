import { useState } from 'react'
import { useAnswer, useAnswerInParts } from '@/build/answers'
import { useBuild, useChangeTests } from '@/build/build'
import { placeOfSkill } from '@/build/skills'
import { GemPicture } from '@/components/Sprite'
import { SelectField } from '@/components/SelectField'
import { ToggleButtons } from '@/components/ToggleButtons'
import { Button } from '@/components/ui/button'
import { Toggle } from '@/components/ui/toggle'
import { parseId } from '@/domain/numbers'
import type { Socket } from '@/domain/sockets'
import { groupOf, without, type Test } from '@/domain/tests'
import type { Moves } from '@/engine/types'
import { useSockets } from '@/features/skills/useSockets'
import { changePage, usePage } from '@/stores/page'
import { useListView } from '../list/columns'
import { MeasuredWith } from '../list/MeasuredWith'
import { ListColumns, OptionHeads } from '../list/OptionHeads'
import { Measuring, OptionHeader, OptionList, OptionSearch } from '../list/OptionList'
import { openPlace } from '../open-place'
import { bestToChange, movesOfSupport } from './group-supports'
import { SocketButtons } from './SocketButtons'
import { SupportGroupsList } from './SupportGroupsList'
import { SupportSets } from './SupportSets'

const PARTS = 5
const TIERS = [1, 2, 3, 4, 5].map((tier) => ({ value: tier, label: `Up to tier ${tier}` }))

interface SupportOptionsProps {
  skill: string
  /** The key of the socket you clicked. */
  socket?: string
}
/** The supports of one skill: its sockets, the strongest sets, and every support that fits. */
export function SupportOptions({ skill, socket }: SupportOptionsProps) {
  const { me, tests, picked, numbers, isCurrent } = useBuild()
  const changeTests = useChangeTests()
  const { bare, sockets } = useSockets(skill)
  const worth = useAnswer('sockets', { on: skill }, { about: skill }).data?.sockets
  const { data: before } = useAnswer('sockets', { on: skill }, { tests: bare, about: skill })
  const first = picked.find((id) => parseId(id).skill?.skill === skill)
  const open =
    sockets?.find(({ key }) => key === socket) ??
    bestToChange(sockets ?? [], before?.sockets, first)
  const isGone = isCurrent && !!numbers && !groupOf(numbers.groups, skill)

  const header = (
    <>
      <OptionHeader
        title={`Supports for ${skill}`}
        note={`Measured on ${skill}. Click a socket, then a support from the list.`}
        picture={<GemPicture name={skill} className="size-11 rounded-[5px]" />}
      >
        {open?.test && (
          <Button variant="testing" onClick={() => changeTests(without(tests, open.test))}>
            {open.own ? `Back to ${open.own.name}` : 'Leave it empty'}
          </Button>
        )}
      </OptionHeader>
      <ToggleButtons
        label="What to change"
        className="mb-2"
        value="supports"
        onChange={(next) => next === 'skill' && openPlace(placeOfSkill({ me, tests }, skill))}
        choices={[
          { value: 'supports', label: 'Supports' },
          { value: 'skill', label: 'Another skill instead' },
        ]}
      />
    </>
  )
  if (!sockets?.length)
    return (
      <OptionList>
        {header}
        <Measuring>
          {isGone
            ? `You don't have ${skill} with what you test.`
            : sockets
              ? 'It has no support sockets.'
              : 'Measuring.'}
        </Measuring>
      </OptionList>
    )
  return (
    <OptionList>
      {header}
      <SocketButtons skill={skill} sockets={sockets} open={open} worth={worth ?? []} />
      <SupportLists {...{ skill, sockets, open, bare }} />
    </OptionList>
  )
}

interface SupportListsProps {
  skill: string
  sockets: Socket[]
  open?: Socket
  bare: Test[]
}
function SupportLists({ skill, sockets, open, bare }: SupportListsProps) {
  const { tests } = useBuild()
  const [typed, setTyped] = useState('')
  const tier = usePage((page) => page.tier)
  const lineage = usePage((page) => page.lineage)
  const others = without(tests, open?.test)
  const all = useAnswerInParts('supports', { on: skill, out: open?.own?.id }, PARTS, {
    tests: others,
    about: skill,
    enabled: !!open,
  })
  // The sets take longer, so they come after the list.
  const sets = useAnswerInParts(
    'best',
    { on: skill, size: sockets.length, tier, ...(lineage && { lineage }) },
    sockets.length,
    { tests: bare, about: skill, enabled: all.isDone }
  )
  const error = all.error ?? sets.error
  const supports = all.answers.flatMap((answer) => answer.supports)
  const rows: Moves[] = [...supports.map(movesOfSupport), ...(sets.answers.at(-1)?.best ?? [])]
  const view = useListView(rows, { skill })
  return (
    <ListColumns view={view}>
      <OptionSearch label="Find a support or effect" value={typed} onChange={setTyped}>
        <SelectField
          label="Highest tier you have"
          choices={TIERS}
          value={tier}
          onChange={(next) => changePage({ tier: next })}
        />
        <Toggle
          variant="outline"
          pressed={lineage}
          onPressedChange={(next) => changePage({ lineage: next })}
        >
          Lineage
        </Toggle>
      </OptionSearch>
      <OptionHeads
        rows={rows}
        note={open?.own ? `Instead of ${open.own.name}, which is yours and on top.` : ''}
      />
      {!typed && (
        <MeasuredWith tests={bare}>
          <SupportSets {...{ skill, sockets, bare, open, sets }} />
        </MeasuredWith>
      )}
      {open && all.isDone && (
        <MeasuredWith tests={others}>
          <SupportGroupsList {...{ skill, sockets, open, typed, supports, view }} />
        </MeasuredWith>
      )}
      <Measuring>
        {error ?? (!all.isDone && `Measuring every support that fits: ${all.percent}%.`)}
      </Measuring>
    </ListColumns>
  )
}
