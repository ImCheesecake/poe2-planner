import type { Roll, Rolls } from '@/engine/item-answers'
import { ATTRIBUTES, MOST_RESISTANCE, RESISTANCES, type Caps } from './limits'
import { movesOf } from './moves'
import type { Names } from './names'
import {
  parseId,
  writeChange,
  writeValue,
  type Change,
  type NumberInfo,
  type Values,
} from './numbers'
import { lowerFirst } from './words'

export const HIT_POOL = 'TotalEHP'
const POOLS = new Set(['Life', 'EnergyShield', 'Mana'])
/** Numbers said under a stat when none of yours move, and the ones that get worse. */
const MOST_SAID = 2

interface Stats {
  off: number[]
  add: string[]
}
export const isTicked = ({ high }: Pick<Roll, 'high'>, { add }: Pick<Stats, 'add'>) =>
  high.every((line) => add.includes(line))
/** Ticked, a stat is on the item at its strongest roll, in the place of the same stat. */
export const flipRoll = <T extends Stats>(item: T, roll: Pick<Roll, 'high' | 'off'>): T =>
  isTicked(roll, item)
    ? {
        ...item,
        add: item.add.filter((line) => !roll.high.includes(line)),
        off: item.off.filter((at) => !roll.off.includes(at)),
      }
    : {
        ...item,
        add: [...item.add, ...roll.high],
        off: [...new Set([...item.off, ...roll.off])],
      }
/** A stat the item has comes off, or goes back on. */
export const flipHeld = <T extends Stats>(item: T, at: number): T => ({
  ...item,
  off: item.off.includes(at) ? item.off.filter((other) => other !== at) : [...item.off, at],
})
/** The same item with the weakest roll of every ticked stat. */
export function atWeakest<T extends Stats>(item: T, rolls: Pick<Roll, 'high' | 'low'>[]): T {
  const low = new Map(
    rolls
      .filter((roll) => isTicked(roll, item))
      .flatMap((roll) => roll.high.map((line, index) => [line, roll.low[index] ?? line]))
  )
  return { ...item, add: item.add.map((line) => low.get(line) ?? line) }
}

/** How many prefixes or suffixes are taken: the item's own that are still on it, and the ticked ones. */
export function placesTaken({ held, places, rolls }: Rolls, item: Stats, kind: Roll['kind']) {
  const lines = held.filter((line) => line.kind === kind)
  // Two lines can be one prefix, so what is over the room for them doesn't count.
  const over = Math.max(0, lines.length - places[kind])
  const own = lines.filter((line) => !item.off.includes(line.at)).length - over
  const ticked = rolls.filter((roll) => roll.kind === kind && isTicked(roll, item))
  return Math.min(Math.max(0, own) + ticked.length, places[kind])
}

/** "6 to 24%" from "6%" and "24%", or one of them when they are the same. */
function between(low: string, high: string) {
  if (low === high) return high
  const unit = /[^\d]*$/.exec(high)?.[0] ?? ''
  return `${unit && low.endsWith(unit) ? low.slice(0, -unit.length) : low} to ${high}`
}
export const writeRange = (info: NumberInfo, low: number, high: number) =>
  between(writeValue(info, low), writeValue(info, high))

/** What a stat adds, from its weakest roll to its strongest: "+95 to 409". */
export function writeGain(info: NumberInfo, low = 0, high = 0): Change {
  const [weakest, strongest] = [writeChange(info, low), writeChange(info, high)]
  if (!weakest.text)
    return strongest.text ? { ...strongest, text: `up to ${strongest.text}` } : strongest
  if (!strongest.text) return { text: `${weakest.text} to 0` }
  const isGain = weakest.text[0] === '+' && strongest.text[0] === '+'
  const text = between(weakest.text, strongest.text)
  return {
    text: isGain ? text.replace(' to +', ' to ') : text,
    tone: weakest.tone === strongest.tone ? strongest.tone : undefined,
  }
}

/** Whether a stat moves one of these numbers enough to write down. */
export const hasGain = ({ weakest, diff }: Roll, ids: string[], names: Names) =>
  ids.some((id) => {
    const info = names.infoOf(id)
    return !!info && !!writeGain(info, weakest[id], diff[id]).text
  })

export interface About {
  answer: Rolls
  /** The character with what you wear there. */
  before: Values
  caps: Caps
  names: Names
  picked: string[]
}
export interface RollNote {
  text: string
  /** You can't use everything you have on without it. */
  isNeed?: boolean
  tone?: Change['tone']
}

/** What an attribute you are short of without the worn item needs. */
function attributeNotes(
  { diff, weakest }: Roll,
  { answer: { short, instead } }: About
): RollNote[] {
  return ATTRIBUTES.flatMap(({ has, name }) => {
    const [, now = 0, needs = 0] = short.find(([attribute]) => attribute === name) ?? []
    const missing = Math.ceil(needs - now)
    if (missing <= 0 || !((diff[has] ?? 0) > 0)) return []
    const enough =
      (weakest[has] ?? 0) >= missing ? 'Any roll covers it' : `${missing} or more covers it`
    const without = instead ? `Without ${instead} you` : 'You'
    return [
      {
        text: `${without} are ${missing} ${name} short. ${enough}, and so can other gear.`,
        tone: 'worse',
        isNeed: true,
      },
    ]
  })
}

/** How much of a resistance matches the worn item, and how much is as much as you can have. */
function resistanceNotes({ diff }: Roll, { answer: { bare, instead }, before, caps }: About) {
  const raised = Object.entries(RESISTANCES).filter(([id]) => (diff[id] ?? 0) >= 0.5)
  const what = (name: string) => (raised.length > 1 ? ` ${lowerFirst(name)}` : '')
  return raised.flatMap(([id, name]) => {
    const lost = Math.ceil(-(bare[id] ?? 0))
    const most = caps[id as keyof Caps] ?? MOST_RESISTANCE
    const missing = Math.ceil(most - (before[id] ?? 0) - (bare[id] ?? 0))
    const isInReach = missing <= (diff[id] ?? 0) + 0.5
    const parts = [
      instead && lost > 0 && `${lost}%${what(name)} to match ${instead}`,
      raised.length === 1 && missing > 0 && isInReach && `${missing}% to reach ${most}%`,
      raised.length === 1 &&
        !isInReach &&
        `You have ${Math.round((before[id] ?? 0) + (bare[id] ?? 0))}%`,
    ].filter(Boolean)
    return parts.length ? [{ text: `${parts.join(', ')}.` }] : []
  })
}

const isOverCap = (id: string) => id.endsWith('OverCap')
/** The gain a skill has like every other one, such as life for each kill, is said once and without the skill. */
const once = (notes: RollNote[]) => [...new Map(notes.map((note) => [note.text, note])).values()]

/** What a stat adds to your numbers without a column, and what it costs you. */
function moveNotes(roll: Roll, about: About, columns: string[]): RollNote[] {
  const { names, picked, answer } = about
  const { diff, weakest } = roll
  const isSaid = (id: string) =>
    columns.includes(id) ||
    id in RESISTANCES ||
    isOverCap(id) ||
    ATTRIBUTES.some(({ has }) => has === id)
  const gainOf = (id: string) => writeGain(names.infoOf(id)!, weakest[id], diff[id])
  const isCost = (id: string) => names.infoOf(id)?.price === 'pool' || gainOf(id).tone === 'worse'
  const moved = movesOf(roll, picked, names).filter((id) => !isSaid(id) && gainOf(id).text)
  const yours = moved.filter((id) => picked.includes(id))
  const isShown =
    yours.length > 0 || [...columns, ...Object.keys(RESISTANCES)].some((id) => diff[id])
  const rest = moved.filter((id) => !yours.includes(id) && (!isShown || isCost(id)))
  const said = [...yours, ...rest.slice(0, MOST_SAID)]
  return once(
    said.map((id) => {
      const { text, tone } = gainOf(id)
      const lost = Math.ceil(-(answer.bare[id] ?? 0))
      const isMatched = answer.instead && POOLS.has(id) && lost > 0
      const match = isMatched ? `, ${lost.toLocaleString('en-US')} to match ${answer.instead}` : ''
      return {
        text: `${names.nameOf(id).name} ${text}${match}.`,
        tone: tone === 'worse' ? tone : undefined,
      }
    })
  )
}

/** What to know about a stat, in words: what it makes up for, how much is enough, and what else it does. */
export const notesOf = (roll: Roll, about: About, columns: string[]): RollNote[] => [
  ...attributeNotes(roll, about),
  ...resistanceNotes(roll, about),
  ...moveNotes(roll, about, columns),
]

/** What you can't do without comes first, then resistances, and the biggest effective hit pool. */
export const byNeed = (
  a: { roll: Roll; notes: RollNote[] },
  b: { roll: Roll; notes: RollNote[] }
) => {
  const rank = ({ roll, notes }: typeof a) => {
    const isNeeded = notes.some((note) => note.isNeed)
    const isResistance = Object.keys(RESISTANCES).some((id) => (roll.diff[id] ?? 0) >= 0.5)
    return isNeeded ? 0 : isResistance ? 1 : 2
  }
  return rank(a) - rank(b) || (b.roll.diff[HIT_POOL] ?? 0) - (a.roll.diff[HIT_POOL] ?? 0)
}

/** The skill a damage is of, its part only when several of its parts are there: "Bonestorm, a second". */
export function sayDamage(id: string, damage: string[], names: Names) {
  const own = parseId(id).skill?.skill
  const isOnly = damage.filter((other) => parseId(other).skill?.skill === own).length < 2
  const { group, name } = names.nameOf(id)
  const per = /^(?:Minion d|D)amage (a \w+)$/.exec(name)?.[1] ?? lowerFirst(name)
  return `${isOnly ? own : group}, ${per}`
}

export interface RangeRow {
  id: string
  name: string
  now: string
  after: string
  /** Only when it is so for every roll. */
  tone?: Change['tone']
}
interface Ends {
  now: Values
  low: Values
  high: Values
}
/** What changes from what you wear to the item, from its weakest rolls to its strongest. */
export function rangeRows(ids: string[], { now, low, high }: Ends, names: Names): RangeRow[] {
  return ids.flatMap((id) => {
    const info = names.infoOf(id)
    if (!info || !(id in now || id in high)) return []
    const [was, least, most] = [now, low, high].map((values) => values[id] ?? 0) as [
      number,
      number,
      number,
    ]
    const before = writeValue(info, was)
    const after = writeRange(info, least, most)
    const [a, b] = [writeChange(info, least - was), writeChange(info, most - was)]
    const tone = a.tone === b.tone ? b.tone : undefined
    const damage = ids.filter((each) => parseId(each).skill)
    const name = parseId(id).skill ? sayDamage(id, damage, names) : names.nameOf(id).name
    return after === before ? [] : [{ id, name, now: before, after, tone }]
  })
}

/** What the result shows: your numbers, and the attributes you use. */
export const resultIds = (picked: string[], now: Values) => [
  ...picked.filter((id) => !parseId(id).skill),
  ...ATTRIBUTES.filter(({ has, needs }) => (now[needs] ?? 0) > 0 && !picked.includes(has)).map(
    ({ has }) => has
  ),
  ...picked.filter((id) => parseId(id).skill),
]
