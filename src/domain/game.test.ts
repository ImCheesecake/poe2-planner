import { describe, expect, it } from 'vitest'
import { nameEnemy } from './game'

describe('nameEnemy', () => {
  it('says what the numbers are counted against, where PoB2 answers its own question', () => {
    expect(nameEnemy({ value: 'None', label: 'No' }).label).toBe('Not a boss')
    expect(nameEnemy({ value: 'Pinnacle', label: 'Guardian/Pinnacle Boss' }).label).toBe(
      'Guardian/Pinnacle Boss'
    )
  })
})
