import type { Values } from '@/domain/numbers'
import type { Moves, Rarity, Shortage } from './types'

/** PoB2's answers about items: the ones that could go in a slot, a pasted one, and the stats one could have. */

export type ItemQuestion = { slot?: string; text?: string; off?: number[]; add?: string[] }

interface Wearable {
  level: number
  tooHigh?: boolean
  short?: Shortage[]
  stops?: { slot: string; name: string }[]
}
export interface Unique extends Wearable, Moves {
  name: string
  base: string
  raw: string
  lines: string[]
  unread: string[]
  version?: { names: string[]; count: number }
}
export interface BaseItem extends Moves {
  name: string
  level: number
  raw: string
  stats: Values
  text?: string[]
  when?: string
  /** Only for jewels: the bases it can be on, the stat, and what that does without the points to the socket. */
  on?: string[]
  add?: string[]
  alone?: Values
}
export interface ItemLine extends Moves {
  text: string
  off: boolean
  unread: boolean
  needed?: Shortage[]
  /** Which of the stats you added this is, counted from one. */
  added?: number
}
export interface MeasuredItem extends Wearable, Moves {
  name: string
  base?: string
  on: string
  type: string
  rarity: string
  slot: string
  instead?: string
  points?: number
  lines: ItemLine[]
  choices: ({ slot: string; worn?: string; points?: number } & Moves)[]
  short: Shortage[]
}
/** What an item you have on gives: everything as it is against its slot left empty. */
export interface WornWorth extends Moves {
  slot: string
  name: string
  on: string
  rarity: Rarity
  /** Attributes that are not enough without it. */
  needed: Shortage[]
  loses: string[]
  /** How many of its lines PoB2 can't read. */
  unread: number
}
export type AffixKind = 'Prefix' | 'Suffix'
/** A stat an item can roll, from its weakest roll to its strongest. diff is what the strongest does. */
export interface Roll extends Moves {
  id: string
  text: string
  kind: AffixKind
  low: string[]
  high: string[]
  diff: Values
  weakest: Values
  /** The lines of the item it takes the place of, counted from one. */
  off: number[]
}
export interface Rolls {
  rolls: Roll[]
  /** The ones that change nothing. */
  idle: Pick<Roll, 'id' | 'text' | 'kind'>[]
  /** The stats the item has already. */
  held: { at: number; text: string; kind?: AffixKind }[]
  /** How many prefixes it has room for, and how many suffixes. */
  places: Record<AffixKind, number>
  itemLevel?: number
  corrupted: boolean
  /** What you wear there. */
  instead?: string
  /** The item as it is against what you wear. */
  bare: Values
  short: Shortage[]
}
/** A base without stats, to roll on. */
export interface Blank {
  name: string
  raw: string
  level: number
  /** What is built in. */
  text?: string
}
