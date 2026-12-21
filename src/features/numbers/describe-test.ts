import { CAUTION, isJewel, POINTS } from '@/domain/game'
import { sayWaitAgainst } from '@/domain/situations'
import type { Diff } from '@/domain/stats'
import type { Test } from '@/domain/tests'
import { count, sayNotCounted } from '@/domain/words'
import type { Change, Measurement } from '@/engine/types'

interface About {
  /** The skill the numbers are about. */
  main: string
  measured?: Measurement
  diff?: Diff
  socketName: (slot: string) => string
}

function sayItem(change: Extract<Change, { kind: 'item' }>, { measured, socketName }: About) {
  const isChanged = change.off.length > 0 || change.add.length > 0
  if (!change.text) return 'stats changed'
  const { points, old, unread = 0 } = measured ?? {}
  const place = isJewel(change.slot)
    ? `${points ? `${count(points, 'point')} to the socket` : 'in the socket'} by ${socketName(change.slot)}`
    : `${old ? `instead of ${old}` : 'in an empty slot'}${isChanged ? ', stats changed' : ''}`
  return [place, sayNotCounted(unread)].filter(Boolean).join('. ')
}

function sayNode(measured: Measurement | undefined) {
  const { points = 0, attributes, colour = 'normal' } = measured ?? {}
  const cost = count(points, POINTS[colour].one)
  return attributes
    ? `${cost}, the +5 of ${count(attributes, 'attribute node')} isn't counted`
    : cost
}

function sayChange({ change, replaces }: Test, about: About) {
  switch (change.kind) {
    case 'support': {
      const place = replaces ? `instead of ${replaces}` : 'in an empty socket'
      const waits = (about.measured?.waits ?? []).map((wait) =>
        sayWaitAgainst(wait, about.diff?.damage)
      )
      return [change.skill === about.main ? place : `${place} on ${change.skill}`, ...waits].join(
        '. '
      )
    }
    case 'skill':
      return change.instead
        ? `instead of ${change.instead}, with the supports that fit`
        : 'next to your skills'
    case 'item':
      return sayItem(change, about)
    case 'take':
      return sayNode(about.measured)
    case 'refund':
      return `given back, ${count(-(about.measured?.points ?? 0), 'point')}`
  }
}

/** Where a test went, and what to know about it. */
export const describeTest = (test: Test, about: About) =>
  [sayChange(test, about), CAUTION[test.name]].filter(Boolean).join('. ')
