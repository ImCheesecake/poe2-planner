import { describe, expect, it } from 'vitest'
import { writeLongTime } from './times'

describe('writeLongTime', () => {
  it('writes a minute or more in minutes, hours or days', () => {
    expect(writeLongTime(60)).toBe('1 minute')
    expect(writeLongTime(90)).toBe('1.5 minutes')
    expect(writeLongTime(48584.16)).toBe('13.5 hours')
    expect(writeLongTime(-212547.71)).toBe('-2.5 days')
  })
  it('leaves less than a minute to the seconds', () => {
    expect(writeLongTime(59.99)).toBeUndefined()
  })
})
