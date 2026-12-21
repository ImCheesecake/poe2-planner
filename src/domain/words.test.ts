import { describe, expect, it } from 'vitest'
import { count, listed, lowerFirst, search } from './words'

describe('count', () => {
  it('adds an s for more than one', () => {
    expect(count(1, 'line')).toBe('1 line')
    expect(count(3, 'line')).toBe('3 lines')
  })
})

describe('listed', () => {
  it('joins names the way a sentence does', () => {
    expect(listed(['Zenith II'])).toBe('Zenith II')
    expect(listed(['Fire', 'Cold', 'Lightning'])).toBe('Fire, Cold and Lightning')
  })
})

describe('search', () => {
  it('waits for two letters', () => {
    expect(search('c')).toBeNull()
  })
  it('finds words that start with what was typed', () => {
    const matches = search('cast')!
    expect(matches('Supported Skills have 15% increased Cast Speed')).toBe(true)
    expect(matches('Broadcast')).toBe(false)
  })
  it('finds other forms of a word', () => {
    expect(search('freeze')!('Enemies are Frozen')).toBe(true)
  })
  it('takes signs as they are', () => {
    expect(search('+1 to')!('+1 to Level of all Cold Skills')).toBe(true)
  })
})

describe('lowerFirst', () => {
  it('keeps a first word with more capitals', () => {
    expect(lowerFirst('Damage a hit')).toBe('damage a hit')
    expect(lowerFirst('AoE radius')).toBe('AoE radius')
    expect(lowerFirst('DPS')).toBe('DPS')
  })
})
