import { useLooseItem, useNumbersWith } from '@/build/answers'
import { useBuild, useChangeTests } from '@/build/build'
import { ToggleButtons } from '@/components/ToggleButtons'
import { Button } from '@/components/ui/button'
import { isCharm, isJewel, labelOfSlot } from '@/domain/game'
import { headOfItem } from '@/domain/words'
import { itemIn, without } from '@/domain/tests'
import { useTestItem } from '@/features/gear/useItemTests'
import { stoppedBy, wornIn } from '@/features/gear/worn'
import { useSocketName } from '@/features/tree/tree-context'
import { changePage, select, type ItemTab } from '@/stores/page'
import { DamageOf } from '../list/DamageOf'
import { MeasuredWith } from '../list/MeasuredWith'
import { ListNote, OptionHeader, OptionList } from '../list/OptionList'
import { InsteadOf } from './InsteadOf'
import { ItemStats } from './ItemStats'
import { OtherItems, useLostWithItem } from './OtherItems'
import { PickBase } from './PickBase'
import { RollStats } from './RollStats'

interface ItemOptionsProps {
  slot: string
  tab?: ItemTab
  /** A blank item to roll on. It counts once it has a stat. */
  base?: string
}
/** Everything about one slot: the stats of what is in it, or what else could go there. */
export function ItemOptions({ slot, tab, base }: ItemOptionsProps) {
  const { me, tests } = useBuild()
  const changeTests = useChangeTests()
  const testItem = useTestItem()
  const socketName = useSocketName()
  const test = itemIn(tests, slot)
  const others = without(tests, test)
  const lost = useLostWithItem(slot, others)
  const worn = wornIn(me, useNumbersWith(others), slot)
  const blank = test?.change.text === base ? undefined : base
  const has = !!worn || !!test?.change.text || !!blank
  const item = (!blank && test?.change) || { slot, text: blank, off: [], add: [] }
  const { data } = useLooseItem({ ...item }, has)
  const head = headOfItem(item.text)
  const isBase = head.isWhite
  const isUnique = has && data?.rarity === 'UNIQUE'
  const name = data?.name ?? head.name ?? test?.name ?? worn?.name ?? ''
  const tabs: { value: ItemTab; label: string }[] = [
    ...(isUnique ? [] : [{ value: 'rolls' as const, label: 'What to roll' }]),
    ...(has && !isBase ? [{ value: 'stats' as const, label: `Stats of ${name}` }] : []),
    { value: 'others', label: isJewel(slot) ? 'Other jewels' : 'Pasted items and uniques' },
  ]
  // A white item is a base to roll on, and an empty slot has nothing else to say.
  const start = has && !isBase ? 'stats' : 'rolls'
  const shown = tabs.find(({ value }) => value === tab)?.value ?? start
  const label = isJewel(slot) ? `Jewel socket by ${socketName(slot)}` : (labelOfSlot(slot) ?? slot)
  const moveTo = (next: string) =>
    blank
      ? select({ kind: 'item', slot: next, tab: shown, base: blank })
      : testItem({ ...item, slot: next }, { name, pasted: test?.pasted, tab: shown, from: test })
  return (
    <OptionList>
      <OptionHeader
        title={label}
        note={
          blank ? (
            `Rolling on ${name}${worn ? ` instead of ${worn.name}` : ''}`
          ) : (
            <SlotNote slot={slot} name={name} lost={lost} />
          )
        }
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
      {item.text && !isJewel(slot) && <InsteadOf slot={slot} text={item.text} onChange={moveTo} />}
      {tabs.length > 1 && (
        <ToggleButtons
          label="What to change"
          className="mb-2 flex-wrap"
          value={shown}
          onChange={(next) =>
            changePage({ selection: { kind: 'item', slot, tab: next, base: blank } })
          }
          choices={tabs}
        />
      )}
      <DamageOf />
      {isCharm(slot) && (
        <ListNote>
          This list counts your charms as in use. Your character counts them once you test one.
        </ListNote>
      )}
      <MeasuredWith tests={others}>
        {shown === 'others' && <OtherItems slot={slot} others={others} worn={worn?.name} />}
        {shown === 'stats' && (
          <ItemStats
            key={test?.id}
            slot={slot}
            item={item}
            name={name}
            test={test}
            others={others}
          />
        )}
        {shown === 'rolls' &&
          (has ? (
            <RollStats item={item} name={name} test={test} isBase={isBase} others={others} />
          ) : (
            <PickBase slot={slot} others={others} />
          ))}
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
