import { describe, expect, it } from 'vitest'
import { breaksOf } from './limits'

const caps = { FireResist: 75, ColdResist: 75, LightningResist: 75, ChaosResist: 75 }
const now = { FireResist: 75, ColdResist: 40, ChaosResist: 13, SpiritUnreserved: 10 }

const textsOf = (...about: Parameters<typeof breaksOf>) =>
  breaksOf(...about).map(({ text }) => text)

describe('breaksOf', () => {
  it('says a resistance that falls below the most it can be', () => {
    expect(textsOf({ diff: { FireResist: -14 } }, now, caps)).toEqual(['Fire resistance 75% → 61%'])
  })
  it('says one that was below and falls further, and nothing of one that rises', () => {
    expect(textsOf({ diff: { ColdResist: -10, ChaosResist: 5 } }, now, caps)).toEqual([
      'Cold resistance 40% → 30%',
    ])
  })
  it('says nothing while it stays at the most it can be', () => {
    expect(textsOf({ diff: { FireResist: -1 } }, { FireResist: 80 }, caps)).toEqual([])
  })
  it('says Spirit, attributes and skills you no longer have enough of', () => {
    const swap = {
      diff: { SpiritUnreserved: -40 },
      short: [['Strength', 20, 45]] as [string, number, number][],
      loses: ['Unleash'],
    }
    expect(textsOf(swap, now, caps)).toEqual([
      'You lose Unleash',
      '30 Spirit short',
      'Strength 20, you need 45',
    ])
  })
})
