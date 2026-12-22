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
export interface ItemStat extends Moves {
  text: string
  level: number
  off: number[]
  add: string[]
}
