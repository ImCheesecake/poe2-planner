import { count } from './words'

/** The units of a long time, the longest first. */
const LONG_TIMES = [
  { seconds: 86400, unit: 'day' },
  { seconds: 3600, unit: 'hour' },
  { seconds: 60, unit: 'minute' },
]

/** A time of a minute or more in minutes, hours or days: 592,097 s is 6.9 days. Nothing for less. */
export function writeLongTime(seconds: number) {
  const long = LONG_TIMES.find((each) => Math.abs(seconds) >= each.seconds)
  return long && count(Math.round((seconds / long.seconds) * 10) / 10, long.unit)
}
