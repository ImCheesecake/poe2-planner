import { useBuild } from '@/build/build'
import { MOST_SOCKETS, NEW_SOCKETS, socketsKey } from '@/build/skills'
import { ToggleButtons } from '@/components/ToggleButtons'
import type { Socket } from '@/domain/sockets'
import { changePlan } from '@/stores/plans'

const COUNTS = Array.from({ length: MOST_SOCKETS - NEW_SOCKETS + 1 }, (_, index) =>
  String(NEW_SOCKETS + index)
)

/** How many support sockets the skill has. A code doesn't say, and a Jeweller's Orb adds one. */
export function SocketCount({ skill, sockets }: { skill: string; sockets: Socket[] }) {
  const { character, plan, me, tests } = useBuild()
  const filled = sockets.filter(({ own, gem }) => own || gem).length
  const choose = (count: string) =>
    changePlan(character.id, {
      sockets: { ...plan.sockets, [socketsKey({ me, tests }, skill)]: Number(count) },
    })
  return (
    <div className="mb-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-muted-foreground">
      <span>Support sockets</span>
      <ToggleButtons
        label="Support sockets"
        choices={COUNTS.map((count) => ({
          value: count,
          label: count,
          disabled: Number(count) < filled,
        }))}
        value={COUNTS.includes(String(sockets.length)) ? String(sockets.length) : null}
        onChange={choose}
      />
    </div>
  )
}
