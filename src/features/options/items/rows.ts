import { count, listed, sayNotCounted, sentences } from '@/domain/words'

interface Wearable {
  level: number
  tooHigh?: boolean
  stops?: { name: string }[]
}
/** Why it may not be what the numbers say. The row itself says which attributes fall short. */
export const sayWearable = ({ stops = [], tooHigh, level }: Wearable, unread = 0) =>
  sentences([
    stops.length > 0 && `No room for ${listed(stops.map(({ name }) => name))}.`,
    tooHigh && `From level ${level}.`,
    unread > 0 && `${sayNotCounted(unread)}.`,
  ])

export const sayPoints = (points?: number) => (points ? count(points, 'point') : '')
