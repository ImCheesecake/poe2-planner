import { useAnswer } from '@/build/answers'
import { useBuild } from '@/build/build'
import { measurableSkills } from '@/build/skills'
import { sayWait } from '@/domain/situations'
import { differencesOf, sayDifference } from '@/domain/stats'
import type { Support } from '@/engine/types'
import { TextCard } from '@/features/card/Card'

export const tierOf = ({ lineage, tier }: Pick<Support, 'lineage' | 'tier'>) =>
  lineage ? 'Lineage' : tier ? `Tier ${tier}` : ''

function sayGains({ diff, waits = [] }: Support, about: string) {
  const gains = differencesOf(diff).map(sayDifference)
  const says = gains.length ? gains : waits.slice(0, 1).map(sayWait)
  return says.length
    ? [`What it does for ${about}:`, ...says]
    : [`Changes no number of ${about} in PoB2`]
}

interface SupportCardProps {
  skill: string
  id: string
  name: string
}
/** A support you have: what it says, and what its skill would lose without it. */
export function SupportCard({ skill, id, name }: SupportCardProps) {
  const build = useBuild()
  // When the skill does no damage itself, the numbers are about the one that does.
  const measured = measurableSkills(build).find((each) => each.name === skill)
  const { data, error } = useAnswer('sockets', { on: skill }, { skill: measured?.own })
  const support = data?.sockets.find((each) => each.id === id)
  if (!support) return <TextCard look="gem" name={name} about={error?.message ?? 'Measuring'} />
  return (
    <TextCard
      look="gem"
      name={name}
      about={tierOf(support)}
      lines={support.lines}
      hints={[
        ...sayGains(support, measured?.name ?? build.main),
        support.misses && "PoB2 can't count all its damage",
        'Click to test another one here',
      ]}
    />
  )
}
