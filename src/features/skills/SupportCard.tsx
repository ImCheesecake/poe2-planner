import { useAnswer } from '@/build/answers'
import { useBuild } from '@/build/build'
import { sayMoves } from '@/domain/moves'
import { sayWait } from '@/domain/situations'
import type { Support } from '@/engine/types'
import { TextCard } from '@/features/card/Card'

export const tierOf = ({ lineage, tier }: Pick<Support, 'lineage' | 'tier'>) =>
  lineage ? 'Lineage' : tier ? `Tier ${tier}` : ''

interface SupportCardProps {
  skill: string
  id: string
  name: string
}
/** A support you have: what it says, and what its skill would lose without it. */
export function SupportCard({ skill, id, name }: SupportCardProps) {
  const { picked, names } = useBuild()
  const { data, error } = useAnswer('sockets', { on: skill }, { about: skill })
  const support = data?.sockets.find((each) => each.id === id)
  if (!support) return <TextCard look="gem" name={name} about={error?.message ?? 'Measuring'} />
  const gains = sayMoves(support, picked, names, skill)
  const says = gains.length ? gains : (support.waits ?? []).slice(0, 1).map(sayWait)
  return (
    <TextCard
      look="gem"
      name={name}
      about={tierOf(support)}
      lines={support.lines}
      hints={[
        ...(says.length ? ['What it does:', ...says] : ['Changes no number PoB2 counts']),
        ...(support.unread ?? []).map((line) => `PoB2 doesn't count: ${line}`),
        'Click to test another one here',
      ]}
    />
  )
}
