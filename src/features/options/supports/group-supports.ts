import type { Socket } from '@/domain/sockets'
import type { Moves, Support } from '@/engine/types'

/** Yours, and the others the list shows: not already on the skill, up to the tier you have, Lineage when you ask. */
export const isListed =
  (ownId: string | undefined, tier: number, lineage: boolean) => (support: Support) =>
    support.id === ownId ||
    (!support.on && (support.lineage ? lineage : (support.tier ?? Infinity) <= tier))

/** One that waits for a situation is worth what it does once that is there. */
export const movesOfSupport = (support: Support): Moves => support.waits?.[0] ?? support

/**
 * What a support does by itself, in an emptied socket. In the place of yours it also takes away what yours does, which
 * would put one that does nothing among those that do.
 */
const movesAlone = (support: Support): Moves =>
  support.waits?.[0] ?? { diff: support.gives ?? support.diff }

export type Reach = 'column' | 'other' | 'none'
export interface SupportGroups {
  yours?: Support
  /** They move a number you picked. */
  counting: Support[]
  /** They only move other numbers. */
  other: Support[]
  /** They move nothing PoB2 counts, and say something it can't count. */
  unread: Support[]
  rest: Support[]
}
export function groupSupports(supports: Support[], socket: Socket, reach: (moves: Moves) => Reach) {
  const groups: SupportGroups = { counting: [], other: [], unread: [], rest: [] }
  for (const support of supports) {
    if (support.id === socket.own?.id) groups.yours = support
    else {
      const how = reach(movesAlone(support))
      if (how === 'column') groups.counting.push(support)
      else if (how === 'other') groups.other.push(support)
      else groups[support.unread?.length ? 'unread' : 'rest'].push(support)
    }
  }
  return groups
}

/** An empty socket, or else the one whose support moves your first number least: there a change does most. */
export function bestToChange(sockets: Socket[], worth: Support[] | undefined, first?: string) {
  const empty = sockets.find(({ own }) => !own)
  if (empty || !worth) return empty
  const gives = ({ own }: Socket) =>
    (first && worth.find(({ id }) => id === own?.id)?.diff?.[first]) || 0
  return sockets.toSorted((a, b) => gives(a) - gives(b))[0]
}
