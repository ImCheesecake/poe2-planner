import { isJewel } from '@/domain/game'
import { count, listed, sayNotCounted, sayShortage, sentences } from '@/domain/words'
import type { Shortage } from '@/engine/types'

interface Wearable {
  level: number
  tooHigh?: boolean
  short?: Shortage[]
  stops?: { name: string }[]
}
/** Why it may not be what the numbers say. */
export const sayWearable = ({ stops = [], tooHigh, level, short = [] }: Wearable, unread = 0) =>
  sentences([
    stops.length > 0 && `No room for ${listed(stops.map(({ name }) => name))}.`,
    tooHigh && `From level ${level}.`,
    short.length > 0 && `${sayShortage(short)}.`,
    unread > 0 && `${sayNotCounted(unread)}.`,
  ])

export const sayPlace = (slot: string, socketName: (slot: string) => string) =>
  isJewel(slot) ? `Jewel socket by ${socketName(slot)}` : slot

export const sayPoints = (points?: number) => (points ? count(points, 'point') : '')
