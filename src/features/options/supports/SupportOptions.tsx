import { useState } from 'react'
import { useAnswer, useAnswerInParts } from '@/build/answers'
import { useBuild, useChangeTests } from '@/build/build'
import { GemPicture } from '@/components/Sprite'
import { SelectField } from '@/components/SelectField'
import { Button } from '@/components/ui/button'
import { Toggle } from '@/components/ui/toggle'
import { parseId } from '@/domain/numbers'
import type { Socket } from '@/domain/sockets'
import { groupOf, without, type Test } from '@/domain/tests'
import type { Moves } from '@/engine/types'
import { useSockets } from '@/features/skills/useSockets'
import { sentences } from '@/domain/words'
import { changePage, usePage } from '@/stores/page'
import { useListView, useSortBy } from '../list/columns'
import { MeasuredWith } from '../list/MeasuredWith'
import { useSetNote } from '../list/set-note'
import { ListColumns, OptionHeads } from '../list/OptionHeads'
import { Measuring, OptionHeader, OptionList, OptionSearch } from '../list/OptionList'
import { bestToChange, isListed, movesOfSupport } from './group-supports'
import { SocketButtons } from './SocketButtons'
import { SocketCount } from './SocketCount'
import { SupportGroupsList, YourSupport } from './SupportGroupsList'
import { SupportSets } from './SupportSets'
import { SkillTabs } from '../SkillTabs'

const PARTS = 5
const TIERS = [1, 2, 3, 4, 5].map((tier) => ({ value: tier, label: `Up to tier ${tier}` }))

interface SupportOptionsProps {
  skill: string
  /** The key of the socket you clicked. */
  socket?: string
}
/** The supports of one skill: its sockets, the best sets, and every support that fits. */
export function SupportOptions({ skill, socket }: SupportOptionsProps) {
  const { tests, picked, numbers, isCurrent } = useBuild()
  const changeTests = useChangeTests()
  const { bare, sockets } = useSockets(skill)
  const now = useAnswer('sockets', { on: skill }, { about: skill })
  const { data: before, error: notBefore } = useAnswer(
    'sockets',
    { on: skill },
    { tests: bare, about: skill }
  )
  const worth = now.data?.sockets
  // Which socket the list opens on comes from these, so without them the list can't start.
  const failed = (now.error ?? notBefore)?.message
  const first = picked.find((id) => parseId(id).skill?.skill === skill)
  const open =
    sockets?.find(({ key }) => key === socket) ??
    bestToChange(sockets ?? [], before?.sockets, first)
  const isGone = isCurrent && !!numbers && !groupOf(numbers.groups, skill)
  const setNote = useSetNote(without(tests, open?.test), skill)

  const header = (
    <>
      <OptionHeader
        title={`Supports for ${skill}`}
        note={sentences([
          `Measured on ${skill}.`,
          setNote,
          'Pick a socket, then a support from the list.',
        ])}
        picture={<GemPicture name={skill} className="size-11 rounded-[5px]" />}
      >
        {open?.test && (
          <Button variant="testing" onClick={() => changeTests(without(tests, open.test))}>
            {open.own ? `Back to ${open.own.name}` : 'Leave it empty'}
          </Button>
        )}
      </OptionHeader>
      <SkillTabs skill={skill} value="supports" />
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
      <SocketCount skill={skill} sockets={sockets} />
      <SocketButtons skill={skill} sockets={sockets} open={open} worth={worth ?? []} />
      <SupportLists {...{ skill, sockets, open, bare, failed }} />
    </OptionList>
  )
}

interface SupportListsProps {
  skill: string
  sockets: Socket[]
  open?: Socket
  bare: Test[]
  /** Why the sockets couldn't be measured. */
  failed?: string
}
function SupportLists({ skill, sockets, open, bare, failed }: SupportListsProps) {
  const { tests, names } = useBuild()
  const [typed, setTyped] = useState('')
  const tier = usePage((page) => page.tier)
  const lineage = usePage((page) => page.lineage)
  const sortBy = usePage((page) => page.sortBy)
  const others = without(tests, open?.test)
  const all = useAnswerInParts('supports', { on: skill, out: open?.own?.id }, PARTS, {
    tests: others,
    about: skill,
    enabled: !!open,
  })
  const supports = all.answers.flatMap((answer) => answer.supports)
  const listed = supports.filter(isListed(open?.own?.id, tier, lineage)).map(movesOfSupport)
  // The sets are the best by the column the supports are sorted by, so they can't change which one that is.
  const by = useSortBy(useListView(listed, { skill }))
  // Without a column no set is better than another, and one that only costs less is no best set unless you sort by that.
  const isRanked = !!by && (by === sortBy || !names.infoOf(by)?.price)
  // The sets take longer, so they come after the list.
  const sets = useAnswerInParts(
    'best',
    { on: skill, size: sockets.length, tier, ...(lineage && { lineage }), ...(by && { by }) },
    sockets.length,
    { tests: bare, about: skill, lead: by, enabled: all.isDone && isRanked }
  )
  const error = failed ?? all.error ?? sets.error
  const rows: Moves[] = [...listed, ...(sets.answers.at(-1)?.best ?? [])]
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
          Lineage supports
        </Toggle>
      </OptionSearch>
      <OptionHeads rows={rows} note={open?.own ? `Instead of ${open.own.name}.` : ''} />
      {open && all.isDone && (
        <MeasuredWith tests={others} about={skill}>
          <YourSupport {...{ skill, sockets, open, supports }} />
        </MeasuredWith>
      )}
      {!typed && isRanked && (
        <SupportSets
          {...{ skill, sockets, bare, open, sets }}
          isWaiting={!all.isDone}
          rankedBy={by}
        />
      )}
      {open && all.isDone && (
        <MeasuredWith tests={others} about={skill}>
          <SupportGroupsList {...{ skill, sockets, open, typed, supports, view }} />
        </MeasuredWith>
      )}
      <Measuring>
        {error ?? (!all.isDone && `Measuring every support that fits: ${all.percent}%.`)}
      </Measuring>
    </ListColumns>
  )
}
