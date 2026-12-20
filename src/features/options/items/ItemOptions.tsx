import { useLooseItem, useNumbersWith } from '@/build/answers'
import { useBuild, useChangeTests } from '@/build/build'
import { ToggleButtons } from '@/components/ToggleButtons'
import { Button } from '@/components/ui/button'
import { isCharm, isFlask, isJewel, labelOfSlot } from '@/domain/game'
import { itemIn, without } from '@/domain/tests'
import { stoppedBy, wornIn } from '@/features/gear/worn'
import { useSocketName } from '@/features/tree/tree-context'
import { changePage } from '@/stores/page'
import { MeasuredWith } from '../list/MeasuredWith'
import { OptionHeader, OptionList } from '../list/OptionList'
import { ItemStats } from './ItemStats'
import { OtherItems, useLostWithItem } from './OtherItems'

type Tab = 'others' | 'stats'
interface ItemOptionsProps {
  slot: string
  tab?: Tab
}
/** Everything about one slot: what else could go there, or the stats of what is in it. */
export function ItemOptions({ slot, tab }: ItemOptionsProps) {
  const { me, tests } = useBuild()
  const changeTests = useChangeTests()
  const socketName = useSocketName()
  const test = itemIn(tests, slot)
  const others = without(tests, test)
  const worn = wornIn(me, useNumbersWith(others), slot)
  const has = !!worn || !!test?.change.text
  const item = test?.change ?? { slot, off: [], add: [] }
  const { data } = useLooseItem({ ...item }, has)
  const name = data?.name ?? test?.name ?? worn?.name ?? ''
  const shown: Tab = has && tab === 'stats' ? 'stats' : 'others'
  const label = isJewel(slot) ? `Jewel socket by ${socketName(slot)}` : (labelOfSlot(slot) ?? slot)
  const isPlain = isFlask(slot) || isCharm(slot)
  return (
    <OptionList look={isPlain || shown === 'stats' ? 'plain' : 'gear'}>
      <OptionHeader
        title={label}
        note={<SlotNote slot={slot} name={name} lost={useLostWithItem(slot, others)} />}
      >
        {test && (
          <Button variant="testing" onClick={() => changeTests(others)}>
            {worn && test.change.text
              ? `Back to ${worn.name}`
              : worn
                ? 'Back to its own stats'
                : 'Leave it empty'}
          </Button>
        )}
      </OptionHeader>
      {has && (
        <ToggleButtons
          label="What to change"
          className="mb-2"
          value={shown}
          onChange={(next) => changePage({ selection: { kind: 'item', slot, tab: next } })}
          choices={[
            { value: 'others', label: isJewel(slot) ? 'Other jewels' : 'Other items' },
            { value: 'stats', label: `Stats of ${name}` },
          ]}
        />
      )}
      <MeasuredWith tests={others}>
        {shown === 'stats' ? (
          <ItemStats
            key={test?.id}
            slot={slot}
            item={item}
            name={name}
            test={test}
            others={others}
          />
        ) : (
          <OtherItems slot={slot} others={others} worn={worn?.name} />
        )}
      </MeasuredWith>
    </OptionList>
  )
}

/** What is in the slot now. */
function SlotNote({ slot, name, lost }: { slot: string; name: string; lost: string }) {
  const { me, tests, numbers } = useBuild()
  const test = itemIn(tests, slot)
  const worn = wornIn(me, numbers, slot)
  const blocker = !test && worn && stoppedBy(numbers, slot)
  if (blocker) return `${worn.name} doesn't count with ${blocker} on`
  if (!test) return worn ? `You wear ${worn.name}${lost}` : 'Empty'
  if (!test.change.text) return `Testing other stats on ${name}`
  return `Testing ${name || 'it'}${worn ? ` instead of ${worn.name}` : ''}`
}
