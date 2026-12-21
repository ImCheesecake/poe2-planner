import { describe, expect, it } from 'vitest'
import type { Socket } from '@/domain/sockets'
import type { Moves, Support } from '@/engine/types'
import { groupSupports, type Reach } from './group-supports'

const DAMAGE = 'Exsanguinate|1|damage'
const support = (id: string, more: Partial<Support>): Support => ({
  id,
  name: id,
  lines: [],
  ...more,
})
const reach = ({ diff }: Moves): Reach => (diff?.[DAMAGE] ? 'column' : 'none')
const socket = { own: { id: 'Considered Casting' } } as Socket

describe('groupSupports', () => {
  it('puts one that does nothing by itself apart, though yours is gone in its place', () => {
    const groups = groupSupports(
      [
        support('Considered Casting', { diff: {} }),
        support('Ambrosia I', { diff: { [DAMAGE]: -1021 }, gives: {} }),
        support('Deliberation', { diff: { [DAMAGE]: 376 }, gives: { [DAMAGE]: 1397 } }),
      ],
      socket,
      reach
    )
    expect(groups.yours?.id).toBe('Considered Casting')
    expect(groups.counting.map(({ id }) => id)).toEqual(['Deliberation'])
    expect(groups.rest.map(({ id }) => id)).toEqual(['Ambrosia I'])
  })
})
