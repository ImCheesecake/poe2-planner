import type { Socket } from '@/domain/sockets'
import { byStat, differencesOf, type StatKey } from '@/domain/stats'
import type { Support } from '@/engine/types'

/** Supports also change what a skill costs. That alone is no reason to show one as useful. */
const COSTS = new Set<StatKey>(['LifePercentCost', 'ManaCost'])

export interface SupportGroups {
  /** They change a number now. */
  counting: Support[]
  /** They do once a situation is there. */
  waiting: Support[]
  /** They have damage PoB2 can't count. */
  unread: Support[]
  /** They only change a number that isn't damage or survival. */
  other: Support[]
  rest: Support[]
}
export function groupSupports(supports: Support[], socket: Socket): SupportGroups {
  const groups: SupportGroups = { counting: [], waiting: [], unread: [], other: [], rest: [] }
  const kindOf = (support: Support): keyof SupportGroups => {
    if (support.id === socket.own?.id) return 'counting'
    if (!support.clash && support.alone.some(Boolean)) return 'counting'
    if (support.waits?.length) return 'waiting'
    if (support.misses && !support.clash) return 'unread'
    const changes = differencesOf(support.gives).some(({ key }) => !COSTS.has(key))
    return changes ? 'other' : 'rest'
  }
  for (const support of supports) groups[kindOf(support)].push(support)
  groups.counting.sort(byStat('damage'))
  groups.waiting.sort((a, b) => (b.waits?.[0]?.damage ?? 0) - (a.waits?.[0]?.damage ?? 0))
  return groups
}

/** An empty socket, or else the one whose support gives least: there a change does most. */
export function bestToChange(sockets: Socket[], worth: Support[] | undefined) {
  const empty = sockets.find(({ own }) => !own)
  if (empty || !worth) return empty
  const gives = ({ own }: Socket) => worth.find(({ id }) => id === own?.id)?.diff?.damage ?? 0
  return sockets.toSorted((a, b) => gives(a) - gives(b))[0]
}
