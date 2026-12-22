import { expect, it } from 'vitest'
import { costsOf } from './costs'

const costing = (now: Record<string, number>) =>
  costsOf({
    skill: 'Bonestorm',
    part: 1,
    partName: '',
    per: 'second',
    names: {},
    shown: [],
    now: Object.fromEntries(
      Object.entries(now).map(([key, value]) => [`Bonestorm|1|${key}`, value])
    ),
  })

it('says what a use costs, and a cost a second only for a skill without one', () => {
  expect(costing({ LifePercentCost: 6, LifePercentPerSecondCost: 7.62 })).toEqual(['6% life'])
  expect(costing({ LifeCost: 0, LifePerSecondCost: 61, ManaPerSecondCost: 70 })).toEqual([
    '70 mana a second',
    '61 life a second',
  ])
  expect(costing({ ManaCost: 0 })).toEqual([])
})
