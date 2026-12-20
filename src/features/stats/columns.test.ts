import { describe, expect, it } from 'vitest'
import { columnsFor } from './columns'

const now = { damage: 306287, TotalEHP: 12292, Life: 2154, FireResist: 75 }
const keysWith = (diffs: object[]) => columnsFor(now, now, diffs).map(({ stat }) => stat.key)
const lifeWidth = (diffs: object[]) =>
  columnsFor(now, now, diffs).find(({ stat }) => stat.key === 'Life')!.width

describe('columnsFor', () => {
  it('shows what you have and every resistance, and leaves out the rest', () => {
    const keys = keysWith([])
    expect(keys).toEqual(expect.arrayContaining(['damage', 'TotalEHP', 'Life', 'ChaosResist']))
    expect(keys).not.toContain('Armour')
  })
  it('shows a stat that is only there when it changes, once a test changes it', () => {
    expect(keysWith([])).not.toContain('TotalDotDPS')
    expect(keysWith([{ TotalDotDPS: 47904 }])).toContain('TotalDotDPS')
  })
  it('names damage after what it counts', () => {
    expect(columnsFor({ ...now, per: 'second' }, now, [])[0]!.name).toBe('Damage a second')
  })
  it('makes the two main columns wider', () => {
    const [damage, survival] = columnsFor(now, now, [])
    expect(damage!.isKey && survival!.isKey).toBe(true)
    expect(damage!.width).toBeCloseTo((7 + 0.5) * 1.15, 1)
  })
  it('gives a column room for the longest difference', () => {
    expect(lifeWidth([{ Life: 123456 }])).toBeGreaterThan(lifeWidth([]))
  })
})
