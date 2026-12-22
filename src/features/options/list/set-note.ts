import { useNumbersWith } from '@/build/answers'
import { useBuild } from '@/build/build'
import type { Test } from '@/domain/tests'
import { saySetOut } from '@/domain/words'

/** Which weapon set a list about a skill is measured with, when the table has another one out. */
export function useSetNote(tests: Test[], skill?: string) {
  const { numbers, setup } = useBuild()
  const set = useNumbersWith(tests, skill)?.set
  return skill && set && numbers && set !== numbers.set ? saySetOut(set, setup.set, skill) : ''
}
