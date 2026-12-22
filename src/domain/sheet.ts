import {
  ATTRIBUTES,
  FREE_SPIRIT,
  MOST_RESISTANCE,
  MOVEMENT_SPEED,
  RESISTANCES,
  type Caps,
} from './limits'
import type { Names } from './names'
import {
  prefixOf,
  subtract,
  writeChange,
  writeValue,
  type Change,
  type SkillNumbers,
  type Values,
} from './numbers'
import { upperFirst } from './words'

/** One number of your character, as it is and with what you test. */
export interface SheetRow {
  id: string
  name: string
  now: string
  /** Only when it is another one with what you test. */
  after?: string
  tone?: Change['tone']
  /** What it is measured against, like the most a resistance can be. */
  note?: string
  /** It falls short of that. */
  isShort?: boolean
}
export interface SkillRows {
  skill: string
  rows: SheetRow[]
}

interface Both {
  now: Values
  after: Values
  names: Names
}

const NOTHING = 'none'
type Limit = Pick<SheetRow, 'note' | 'isShort'>
function rowOf(id: string, name: string, { now, after, names }: Both, limit: Limit = {}): SheetRow {
  const info = names.infoOf(id)
  const write = (values: Values) =>
    info && id in values ? writeValue(info, values[id] ?? 0) : NOTHING
  const change = info && writeChange(info, subtract(after, now, names.infoOf)[id])
  const [before, then] = [write(now), write(after)]
  const isOther = before !== then
  return { id, name, now: before, ...limit, ...(isOther && { after: then, tone: change?.tone }) }
}

/** What has to be enough: resistances against the most they can be, attributes against what you use, and Spirit. */
export function limitsOf(both: Both, caps: Caps): SheetRow[] {
  const { after, names } = both
  const resistances = Object.entries(RESISTANCES).map(([id, name]) => {
    const most = caps[id as keyof Caps] ?? MOST_RESISTANCE
    const [has, over] = [after[id] ?? 0, after[`${id}OverCap`] ?? 0]
    const missing = Math.round(most - has)
    return rowOf(id, name, both, {
      isShort: missing > 0,
      note: missing > 0 ? `${missing}% short` : over >= 1 ? `${Math.round(over)}% over` : '',
    })
  })
  const attributes = ATTRIBUTES.filter(({ needs }) => (after[needs] ?? 0) > 0).map(
    ({ has, needs, name }) =>
      rowOf(has, name, both, {
        isShort: (after[has] ?? 0) < (after[needs] ?? 0),
        note: `needs ${Math.round(after[needs] ?? 0)}`,
      })
  )
  const spirit =
    names.infoOf(FREE_SPIRIT) &&
    rowOf(FREE_SPIRIT, 'Free Spirit', both, {
      isShort: (after[FREE_SPIRIT] ?? 0) < 0,
      note: `of ${Math.round(after.Spirit ?? 0)}`,
    })
  return [...resistances, ...attributes, ...(spirit ? [spirit] : [])]
}

const SURVIVAL: [id: string, name?: string][] = [
  ['TotalEHP'],
  ['Life', 'Life'],
  ['EnergyShield'],
  ['Mana', 'Mana'],
  ['Ward'],
  ['Armour'],
  ['Evasion'],
  ['EffectiveBlockChance'],
  [MOVEMENT_SPEED, 'Movement speed'],
]
/** What keeps you alive, and how fast you walk. What you have none of is left out. */
export const survivalOf = (both: Both): SheetRow[] =>
  SURVIVAL.filter(([id]) => both.now[id] || both.after[id]).map(([id, name]) =>
    rowOf(id, name ?? both.names.nameOf(id).name, both)
  )

const HIT = 'AverageHit'
const damageOf = (part?: SkillNumbers) => part?.now[`${prefixOf(part)}damage`] ?? 0
/** What a row of a skill is: its part when it has several, and whether it is a hit or a second. */
const nameIn = ({ partName }: SkillNumbers, isOnly: boolean, per: string) =>
  isOnly || !partName ? upperFirst(per) : `${upperFirst(partName)}, ${per}`

function rowsOfPart(names: Names, isOnly: boolean, now?: SkillNumbers, after?: SkillNumbers) {
  const part = after ?? now
  if (!part) return []
  const both = { now: now?.now ?? {}, after: after?.now ?? {}, names }
  const prefix = prefixOf(part)
  const damage = rowOf(`${prefix}damage`, nameIn(part, isOnly, `a ${part.per}`), both)
  // One hit is no difference from damage a second.
  if (now && after && now.per !== after.per) {
    delete damage.tone
    damage.now += ` a ${now.per}`
  }
  const hasHit = part.per === 'second' && !!part.now[prefix + HIT]
  return hasHit ? [damage, rowOf(prefix + HIT, nameIn(part, isOnly, 'a hit'), both)] : [damage]
}

/** The damage of every part of every skill that does some, now or with what you test. None comes first by itself. */
export function damageOfSkills(
  now: SkillNumbers[],
  after: SkillNumbers[],
  names: Names
): SkillRows[] {
  const keys = new Map<string, { now?: SkillNumbers; after?: SkillNumbers }>()
  for (const part of now) keys.set(prefixOf(part), { now: part })
  for (const part of after) keys.set(prefixOf(part), { ...keys.get(prefixOf(part)), after: part })
  const doing = [...keys.values()].filter((part) => damageOf(part.now) || damageOf(part.after))
  const skills = new Map<string, typeof doing>()
  for (const part of doing) {
    const { skill } = (part.after ?? part.now)!
    skills.set(skill, [...(skills.get(skill) ?? []), part])
  }
  return [...skills].map(([skill, parts]) => ({
    skill,
    rows: parts.flatMap((part) => rowsOfPart(names, parts.length < 2, part.now, part.after)),
  }))
}

/** Numbers you picked that have no row yet. */
export const othersOf = (ids: string[], shown: Set<string>, both: Both): SheetRow[] =>
  ids
    .filter((id) => !shown.has(id) && both.names.infoOf(id))
    .map((id) => rowOf(id, both.names.sayName(id), both))
