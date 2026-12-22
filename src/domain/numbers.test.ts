import { describe, expect, it } from 'vitest'
import {
  byChange,
  followed,
  keptAs,
  parseId,
  renamed,
  skillPartsOf,
  subtract,
  writeChange,
  writeValue,
  type NumberInfo,
  type Values,
} from './numbers'

const info = (about: Partial<NumberInfo>): NumberInfo => ({
  key: 'Life',
  name: 'Life',
  section: '',
  of: 'you',
  digits: 0,
  ...about,
})

describe('parseId', () => {
  it('reads the skill, its part and a minion', () => {
    expect(parseId('Life')).toEqual({ key: 'Life' })
    expect(parseId('Bonestorm|2|damage')).toEqual({
      key: 'damage',
      skill: { skill: 'Bonestorm', part: 2 },
      minion: false,
    })
    expect(parseId('Skeletal Warrior|1|minion:Life').minion).toBe(true)
  })
})

describe('skillPartsOf', () => {
  it('lists each part once, in order', () => {
    const ids = ['Exsanguinate|1|damage', 'Life', 'Bonestorm|2|damage', 'Exsanguinate|1|Speed']
    expect(skillPartsOf(ids)).toEqual([
      { skill: 'Exsanguinate', part: 1 },
      { skill: 'Bonestorm', part: 2 },
    ])
  })
})

describe('writeValue', () => {
  it("writes a number the way PoB2's sidebar does", () => {
    expect(writeValue(info({ digits: 0 }), 5374.6)).toBe('5,375')
    expect(writeValue(info({ digits: 2, unit: 's' }), 2.264)).toBe('2.26 s')
    expect(writeValue(info({ digits: 0, unit: '%' }), 73)).toBe('73%')
    expect(writeValue(info({ digits: 1, scale: 'pc', unit: '%' }), 0.089)).toBe('8.9%')
    expect(writeValue(info({ digits: 0, scale: 'mod', unit: '%' }), 1.25)).toBe('25%')
  })
  it('writes a time of a minute or more in minutes, hours or days', () => {
    const time = info({ digits: 2, unit: 's' })
    expect(writeValue(time, 59.994)).toBe('59.99 s')
    expect(writeValue(time, 592097.2)).toBe('6.9 days')
  })
})

describe('writeChange', () => {
  it('is empty when it rounds to nothing', () => {
    expect(writeChange(info({}), 0.4)).toEqual({ text: '' })
    expect(writeChange(info({}))).toEqual({ text: '' })
  })
  it('has a colour only where PoB2 says which way is better', () => {
    expect(writeChange(info({}), 12)).toEqual({ text: '+12' })
    expect(writeChange(info({ better: 'up' }), -12)).toEqual({ text: '-12', tone: 'worse' })
    expect(writeChange(info({ better: 'down', digits: 2, unit: 's' }), -0.33)).toEqual({
      text: '-0.33 s',
      tone: 'better',
    })
  })
  it('writes a long time in minutes, hours or days', () => {
    const time = info({ better: 'down', digits: 2, unit: 's' })
    expect(writeChange(time, -212547.71)).toEqual({ text: '-2.5 days', tone: 'better' })
  })
})

describe('writeChange of a bar', () => {
  const bar = info({ better: 'down', digits: 2, unit: 's', forever: 1e9 })
  it('says never for one that stops filling, and how fast one that starts fills', () => {
    expect(writeChange(bar, 1e9 - 1.28)).toEqual({ text: 'never', tone: 'worse' })
    expect(writeChange(bar, 1.28 - 1e9)).toEqual({ text: '1.28 s', tone: 'better' })
    expect(writeChange(bar, -0.24)).toEqual({ text: '-0.24 s', tone: 'better' })
  })
})

const infoOf = (id: string) =>
  id.endsWith('BarTime') ? info({ never: true, reach: 60, forever: 1e9 }) : info({})

const seals = (id: string) => (id === 'SealCooldown' ? info({ never: true, reach: 60 }) : info({}))

describe('subtract', () => {
  it('leaves out a number that is new but never without a value, like the time of a seal', () => {
    expect(subtract({ SealCooldown: 2, Life: 960 }, { Life: 960 }, seals)).toEqual({ Life: 0 })
  })
  it('counts a bar that stops or starts filling as from or to forever', () => {
    const [bar, damage] = ['Freezing Trap|1|FreezeBarTime', 'Freezing Trap|1|damage']
    const fills = { [bar]: 1.28, [damage]: 100 }
    const never = { [damage]: 100 }
    expect(subtract(never, fills, infoOf)).toEqual({ [bar]: 1e9 - 1.28, [damage]: 0 })
    expect(subtract(fills, never, infoOf)).toEqual({ [bar]: 1.28 - 1e9, [damage]: 0 })
  })
  it('says nothing of a bar no fight fills that stops, or of a part that is gone', () => {
    const [bar, damage] = ['Freezing Trap|1|FreezeBarTime', 'Freezing Trap|1|damage']
    expect(subtract({ [damage]: 1 }, { [bar]: 70, [damage]: 1 }, infoOf)).toEqual({ [damage]: 0 })
    expect(subtract({ Life: 1 }, { [bar]: 2, [damage]: 1, Life: 1 }, infoOf)).toEqual({ Life: 0 })
  })
  it('leaves out a number beyond its reach before and after, like a bar no fight fills', () => {
    const before = { FreezeBarTime: 592097, PinBarTime: 70 }
    const after = { FreezeBarTime: 379550, PinBarTime: 50 }
    expect(subtract(after, before, infoOf)).toEqual({ PinBarTime: -20 })
  })
  it("leaves out a crit multiplier when the hits can't crit before or after", () => {
    const before = { 'Eternal Screams|1|CritChance': 15, 'Eternal Screams|1|CritMultiplier': 2.95 }
    const after = { 'Eternal Screams|1|CritChance': 0, 'Eternal Screams|1|CritMultiplier': 1 }
    expect(subtract(after, before)).toEqual({ 'Eternal Screams|1|CritChance': -15 })
  })
  it('counts a number that is new as gained from nothing', () => {
    expect(subtract({ Life: 960, LifeFlask: 300 }, { Life: 900 })).toEqual({
      Life: 60,
      LifeFlask: 300,
    })
  })
})

describe('renamed and followed', () => {
  it("puts a replaced skill's numbers under the skill that takes its place", () => {
    expect(renamed('Exsanguinate|2|damage', 'Exsanguinate', 'Bonestorm')).toBe('Bonestorm|1|damage')
    expect(renamed('Life', 'Exsanguinate', 'Bonestorm')).toBe('Life')
    expect(renamed('Exsanguinate Echo|1|damage', 'Exsanguinate', 'Bonestorm')).toBe(
      'Exsanguinate Echo|1|damage'
    )
    expect(
      followed({ 'Exsanguinate|1|damage': 8001, Life: 960 }, 'Exsanguinate', 'Bonestorm')
    ).toEqual({ 'Bonestorm|1|damage': 8001, Life: 960 })
  })

  it('keeps the first part of a skill you test under yours, and its other parts as its own', () => {
    expect(keptAs('Bonestorm|1|damage', 'Bonestorm', 'Exsanguinate')).toBe('Exsanguinate|1|damage')
    expect(keptAs('Bonestorm|2|damage', 'Bonestorm', 'Exsanguinate')).toBe('Bonestorm|2|damage')
    expect(keptAs('Life', 'Bonestorm', 'Exsanguinate')).toBe('Life')
  })
})

describe('byChange', () => {
  it('puts the best first, the way PoB2 says is better', () => {
    const rows: { diff: Values }[] = [
      { diff: { Time: 0.2 } },
      { diff: { Time: -0.3 } },
      { diff: {} },
    ]
    expect(rows.toSorted(byChange('Time', info({ better: 'down' })))[0]).toBe(rows[1])
    expect(rows.toSorted(byChange('Time'))[0]).toBe(rows[0])
  })
})
