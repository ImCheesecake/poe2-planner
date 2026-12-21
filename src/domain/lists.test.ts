import { describe, expect, it } from 'vitest'
import { toggled } from './lists'

describe('toggled', () => {
  it('takes an item out, or puts it in at the end', () => {
    expect(toggled(['Life', 'Mana'], 'Life')).toEqual(['Mana'])
    expect(toggled(['Life'], 'Mana')).toEqual(['Life', 'Mana'])
  })
})
