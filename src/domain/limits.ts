import type { Shortage } from '@/engine/types'
import type { Values } from './numbers'
import { listed, sayShortage } from './words'

export const RESISTANCES = {
  FireResist: 'Fire resistance',
  ColdResist: 'Cold resistance',
  LightningResist: 'Lightning resistance',
  ChaosResist: 'Chaos resistance',
} as const
type Resistance = keyof typeof RESISTANCES
export const MOVEMENT_SPEED = 'EffectiveMovementSpeedMod'
/** Numbers only some changes move, but always worth a word: a list says them under a row instead of in a column. */
export const isSaidUnderRow = (id: string) => id in RESISTANCES || id === MOVEMENT_SPEED
/** The most each resistance can be, as PoB2 works it out. */
export type Caps = Partial<Record<Resistance, number>>
export const MOST_RESISTANCE = 75

export const FREE_SPIRIT = 'SpiritUnreserved'
export const ATTRIBUTES = [
  { has: 'Str', needs: 'ReqStr', name: 'Strength' },
  { has: 'Dex', needs: 'ReqDex', name: 'Dexterity' },
  { has: 'Int', needs: 'ReqInt', name: 'Intelligence' },
] as const

export interface Swap {
  diff?: Values
  /** Attributes that are no longer enough. */
  short?: Shortage[]
  /** Skills that go with the item. */
  loses?: string[]
}

interface Break {
  text: string
  /** The number that says the same. */
  id?: string
}

const whole = (value: number) => Math.round(value)

/**
 * What a change breaks that something else has to repair: a resistance that falls and ends below the most it can be,
 * attributes that no longer reach what gear and gems need, Spirit you don't have, and skills that go.
 */
export function breaksOf(
  { diff = {}, short = [], loses = [] }: Swap,
  before: Values,
  caps: Caps
): Break[] {
  const resistances = (Object.keys(RESISTANCES) as Resistance[]).flatMap((id) => {
    const now = before[id] ?? 0
    const change = diff[id] ?? 0
    const isBroken = change <= -0.5 && now + change < (caps[id] ?? MOST_RESISTANCE)
    const text = `${RESISTANCES[id]} ${whole(now)}% → ${whole(now + change)}%`
    return isBroken ? [{ id, text }] : []
  })
  const spirit = (before[FREE_SPIRIT] ?? 0) + (diff[FREE_SPIRIT] ?? 0)
  return [
    ...(loses.length ? [{ text: `You lose ${listed(loses)}` }] : []),
    ...resistances,
    ...(spirit < 0 && (diff[FREE_SPIRIT] ?? 0) < 0
      ? [{ id: FREE_SPIRIT, text: `${whole(-spirit)} Spirit short` }]
      : []),
    ...(short.length ? [{ text: sayShortage(short) }] : []),
  ]
}
