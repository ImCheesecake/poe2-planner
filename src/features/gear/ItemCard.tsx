import { Fragment, type ReactNode } from 'react'
import { useLooseItem } from '@/build/answers'
import { useBuild } from '@/build/build'
import { sayMoves } from '@/domain/moves'
import type { Names } from '@/domain/names'
import { itemIn } from '@/domain/tests'
import { sayShortage } from '@/domain/words'
import type { MeasuredItem } from '@/engine/item-answers'
import type { Rarity, WornItem } from '@/engine/types'
import { Card, CardLines, TextCard } from '@/features/card/Card'
import { wornIn } from './worn'

const rarityOf = (rarity: string) => rarity.toLowerCase() as Rarity

const lineWorth = ({ lines }: MeasuredItem, picked: string[], names: Names) =>
  new Map(
    lines.flatMap((line): [string, string][] => {
      if (line.unread) return [[line.text, "PoB2 doesn't count this"]]
      const says = sayMoves(line, picked, names)
      return says.length ? [[line.text, says.join(', ')]] : []
    })
  )

/** The line between the parts, in the colour of the rarity. */
const Line = ({ rarity }: { rarity: Rarity }) =>
  rarity !== 'normal' && (
    <img
      src={`${import.meta.env.BASE_URL}img/line-${rarity}.webp`}
      alt=""
      width={300}
      height={10}
    />
  )

interface PartProps {
  lines: string[]
  worth?: Map<string, string>
  rarity: Rarity
  className: string
}
const Part = ({ lines, worth, rarity, className }: PartProps) =>
  lines.length > 0 && (
    <>
      <Line rarity={rarity} />
      <CardLines
        className={className}
        lines={lines.map((text) => (
          <>
            {text}
            {worth?.has(text) && (
              <span className="block text-sm text-foreground">{worth.get(text)}</span>
            )}
          </>
        ))}
      />
    </>
  )

/** An item you wear, the way the game shows it, with what each line does for you. */
function WornCard({ item, measured }: { item: WornItem; measured?: MeasuredItem }) {
  const { picked, names } = useBuild()
  const part = { worth: measured && lineWorth(measured, picked, names), rarity: item.rarity }
  return (
    <Card look={item.rarity} name={item.name} base={item.base}>
      <div className="flex flex-col text-muted-foreground">
        {item.props.map((line) => {
          const [name, value] = line.split(': ')
          return (
            <Fragment key={line}>
              <span>
                {name}
                {value && <span className="text-white">: {value}</span>}
              </span>
            </Fragment>
          )
        })}
        <span>{item.req}</span>
      </div>
      <Part {...part} lines={item.grants} className="text-white" />
      <Part {...part} lines={item.implicit} className="text-modifier" />
      <Part {...part} lines={item.runeMods} className="text-rune" />
      <Part {...part} lines={item.mods} className="text-modifier" />
      <Part {...part} lines={item.free ? ['Empty rune socket'] : []} className="text-testing" />
      <Hints lines={['Pick to test another item here']} />
    </Card>
  )
}
const Hints = ({ lines }: { lines: ReactNode[] }) => (
  <CardLines lines={lines} className="text-testing" />
)

function MeasuredCard({ item }: { item: MeasuredItem }) {
  const { picked, names } = useBuild()
  const rarity = rarityOf(item.rarity)
  return (
    <Card look={rarity} name={item.name} base={item.base}>
      {item.level > 0 && <span className="text-muted-foreground">Requires Level {item.level}</span>}
      <Part
        lines={item.lines.map(({ text }) => text)}
        worth={lineWorth(item, picked, names)}
        rarity={rarity}
        className="text-modifier"
      />
      <Hints
        lines={[
          `Instead of ${item.instead || 'nothing'}`,
          ...sayMoves(item, picked, names),
          sayShortage(item.short),
        ].filter(Boolean)}
      />
    </Card>
  )
}

/** The item in a slot: the one you test there, or else the one you wear. */
export function SlotCard({ slot }: { slot: string }) {
  const { me, tests, numbers } = useBuild()
  const test = itemIn(tests, slot)
  const isOther = !!test?.change.text
  const { data } = useLooseItem(test ? { ...test.change } : { slot })
  const worn = wornIn(me, numbers, slot)
  if (!isOther && worn?.item) return <WornCard item={worn.item} measured={data} />
  if (data) return <MeasuredCard item={data} />
  return <TextCard look="normal" name={test?.name ?? worn?.name ?? ''} about="Measuring" />
}

export function PastedCard({ text }: { text: string }) {
  const { data, error } = useLooseItem({ text })
  if (data) return <MeasuredCard item={data} />
  return <TextCard look="normal" name="Item" about={error?.message ?? 'Measuring'} />
}
