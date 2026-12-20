import { useNumbersWith } from '@/build/answers'
import { useBuild } from '@/build/build'
import { roomIn } from '@/build/skills'
import { socketsOf } from '@/domain/sockets'
import { groupOf, supportsOn, without } from '@/domain/tests'

/** The sockets of a skill with what you test in them, or nothing while PoB2 measures. */
export function useSockets(skill: string) {
  const { me, tests } = useBuild()
  const own = supportsOn(tests, skill)
  /** What you test, without the supports of this skill. */
  const bare = without(tests, ...own)
  const numbers = useNumbersWith(bare)
  const group = numbers && groupOf(numbers.groups, skill)
  return { bare, sockets: group && socketsOf(group, own, roomIn({ me, tests }, skill)) }
}
