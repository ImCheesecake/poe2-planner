import type { PointColour } from '@/engine/types'

export interface Slot {
  /** PoB2's name for it. */
  id: string
  label: string
  row: number
  column: number
  height: number
  width: number
}
const slot = (
  id: string,
  label: string,
  row: number,
  column: number,
  height: number,
  width: number
): Slot => ({ id, label, row, column, height, width })

/** Same places as in the game: on a grid of eight by eight. */
export const SLOTS = [
  slot('Weapon 1', 'Weapon', 1, 1, 4, 2),
  slot('Helmet', 'Helmet', 1, 4, 2, 2),
  slot('Weapon 2', 'Off hand', 1, 7, 4, 2),
  slot('Amulet', 'Amulet', 3, 6, 1, 1),
  slot('Body Armour', 'Body armour', 3, 4, 3, 2),
  slot('Ring 1', 'Left ring', 4, 3, 1, 1),
  slot('Ring 2', 'Right ring', 4, 6, 1, 1),
  slot('Gloves', 'Gloves', 5, 2, 2, 2),
  slot('Boots', 'Boots', 5, 6, 2, 2),
  slot('Belt', 'Belt', 6, 4, 1, 2),
  slot('Flask 1', 'Life flask', 7, 2, 2, 1),
  slot('Flask 2', 'Mana flask', 7, 7, 2, 1),
]
export const CHARM_SLOTS = ['Charm 1', 'Charm 2', 'Charm 3']
/** Free places in that grid for the jewel sockets on the tree: row and column. */
export const SOCKET_PLACES = [
  [8, 4],
  [8, 5],
  [8, 3],
  [8, 6],
  [7, 1],
  [8, 1],
  [7, 8],
  [8, 8],
  [6, 1],
  [6, 8],
] as const

export const ROMAN = ['I', 'II', 'III'] as const
export const romanOf = (set: number) => ROMAN[set - 1] ?? ''
/** What PoB2 adds to the name of a weapon slot for each weapon set. */
const WEAPON_SETS = ['', ' Swap', ' Set 3']
export const slotInSet = (id: string, set: number) =>
  id.startsWith('Weapon') ? id + (WEAPON_SETS[set - 1] ?? '') : id

export const isJewel = (id: string) => id.startsWith('Jewel')
export const isCharm = (id: string) => id.startsWith('Charm')
export const isFlask = (id: string) => id.startsWith('Flask')
export const flaskKind = (id: string) =>
  id === 'Flask 1' ? 'Life' : id === 'Flask 2' ? 'Mana' : null
export const nodeOfSocket = (id: string) => Number(id.slice('Jewel '.length))
export const socketOfNode = (node: number) => `Jewel ${node}`

/** The label of a slot in the gear, or nothing when the gear doesn't show it. */
export const labelOfSlot = (id: string) =>
  isCharm(id)
    ? 'Charm'
    : SLOTS.find((each) => WEAPON_SETS.some((_, set) => slotInSet(each.id, set + 1) === id))?.label

/** Charms only do something while they are active. */
export const CHARMS_IN_USE = CHARM_SLOTS.map((id) => `use:${id}`)

export type Spend = 'normal' | 'ascendancy' | PointColour
export interface Points {
  one: string
  most?: number
  /** The weapon set it counts with. */
  set?: number
}
export const POINTS: Record<Spend, Points> = {
  normal: { one: 'point' },
  red: { one: 'red point', most: 24, set: 1 },
  green: { one: 'green point', most: 24, set: 2 },
  blue: { one: 'blue point', set: 3 },
  ascendancy: { one: 'ascendancy point', most: 8 },
}
export const SPENDS = Object.keys(POINTS) as Spend[]
export const colourOf = (spend: Spend) =>
  spend === 'normal' || spend === 'ascendancy' ? undefined : spend

/** What the game takes off elemental resistances in each act, from PoB2's list. */
export const ACTS = [
  'Act 1, none',
  'Act 2, -10%',
  'Act 3, -20%',
  'Act 4, -30%',
  'Act 5, -40%',
  'Act 6, -50%',
  'Endgame, -60%',
]

/** "Act 5", or "Endgame". */
export const nameAct = (act: number) => ACTS[act - 1]?.split(',')[0] ?? ''

/** PoB2 asks "Is the enemy a Boss?" and answers No. Here the choice says what the numbers are counted against. */
const ENEMY_NAMES: Record<string, string> = { None: 'Not a boss' }
export const nameEnemy = ({ value, label }: { value: string; label: string }) => ({
  value,
  label: ENEMY_NAMES[value] ?? label,
})

const NEEDS_CORPSE = 'PoB2 counts a corpse for every cast'
/** What PoB2 counts in a way the game may not. */
export const CAUTION: Record<string, string | undefined> = {
  'Touch the Arcane': 'PoB2 counts Arcane Surge as always on',
  Excruciation: 'Only while the enemy is pinned',
  'Detonate Dead': NEEDS_CORPSE,
  Decompose: NEEDS_CORPSE,
}
