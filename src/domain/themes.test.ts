import { describe, expect, it } from 'vitest'
import type { OwnSkill } from '@/engine/types'
import { themeOfLine, themesOf } from './themes'
import { linesOfTree, whyStill } from './tree-lines'

const skill = (name: string, tags: string[], weapons?: string, supports = 1): OwnSkill => ({
  name,
  text: '',
  level: 1,
  tags,
  weapons,
  part: 1,
  gems: Array.from({ length: supports }, (_, index) => ({ id: String(index), name: 'Support' })),
})
const own = (skills: OwnSkill[], values = {}) =>
  themesOf({ skills, values })
    .filter(({ isOwn }) => isOwn)
    .map(({ name }) => name)

describe('themesOf', () => {
  it('are yours by the words of your skills, their weapon and your defences', () => {
    const themes = own([skill('Ice Shot', ['attack', 'cold'], 'Bow')], { EnergyShield: 0 })
    expect(themes).toEqual(expect.arrayContaining(['Bows', 'Attacks', 'Cold', 'Elemental', 'Life']))
    expect(themes).not.toEqual(expect.arrayContaining(['Crossbows']))
    expect(themes).not.toContain('Energy shield')
    expect(themes).not.toContain('Spells')
  })
  it('take nothing from a skill without supports, unless none has any', () => {
    const strike = skill('Mace Strike', ['attack'], 'One Hand Mace', 0)
    expect(own([strike, skill('Spark', ['spell'])])).not.toContain('Attacks')
    expect(own([strike])).toContain('Attacks')
  })
})

it('a line goes with the narrowest theme', () => {
  expect(themeOfLine('Minions deal 8% increased Damage')).toBe('Minions')
  expect(themeOfLine('15% increased maximum Energy Shield')).toBe('Energy shield')
  expect(themeOfLine('+10% to Cold Resistance')).toBe('Resistances')
  expect(themeOfLine('20% increased Critical Spell Damage Bonus')).toBe('Critical hits')
  expect(themeOfLine('15% increased Block chance with Shields')).toBe('Shields and block')
  expect(themeOfLine('10% increased Damage')).toBe('Damage')
})

describe('linesOfTree', () => {
  it('adds up the first number of the same stat, apart for each weapon set', () => {
    const groups = linesOfTree([
      { id: 1, set: 0, lines: ['3% increased Cast Speed'] },
      { id: 2, set: 0, lines: ['16% increased Cast Speed', '15% increased Mana Cost of Skills'] },
      { id: 3, set: 1, lines: ['3% increased Cast Speed'] },
    ])
    expect(groups).toEqual([
      {
        theme: 'Cast speed',
        lines: [
          { text: '19% increased Cast Speed', set: 0, nodes: [1, 2] },
          { text: '3% increased Cast Speed', set: 1, nodes: [3] },
        ],
      },
      { theme: 'Mana', lines: [{ text: '15% increased Mana Cost of Skills', set: 0, nodes: [2] }] },
    ])
  })
  it('keeps a line without a number as it is', () => {
    const line = 'Skills gain a Base Life Cost equal to Base Mana Cost'
    expect(linesOfTree([{ id: 1, set: 0, lines: [line] }])[0]?.lines[0]?.text).toBe(line)
  })
})

it('whyStill gives the reason a node moves nothing', () => {
  const situational = "20% increased Spell Damage if you've dealt a Critical Hit Recently"
  expect(whyStill(['Strikes deal Splash Damage'], ['Strikes deal Splash Damage'])).toMatch("can't")
  expect(whyStill([situational])).toMatch('situation')
  expect(whyStill(['10% increased Armour'])).toMatch('no number of this build')
})
