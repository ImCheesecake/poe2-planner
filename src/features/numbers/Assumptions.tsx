import { useBuild } from '@/build/build'
import { flipped } from '@/build/questions'
import { SelectField } from '@/components/SelectField'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { ACTS, nameEnemy } from '@/domain/game'
import { saySituation } from '@/domain/situations'
import { upperFirst } from '@/domain/words'
import type { Numbers } from '@/engine/types'
import { changePlan } from '@/stores/plans'
import { useBoxesThatCount } from './boxes-that-count'

/** What the numbers are counted against. Every choice is PoB2's own, and each can be changed here. */
export function Assumptions({ numbers }: { numbers: Numbers }) {
  const { character, me, plan } = useBuild()
  const boxesThatCount = useBoxesThatCount()
  const change = (next: Parameters<typeof changePlan>[1]) => changePlan(character.id, next)
  const flip = (name: string) => change(flipped({ me, plan, isCode: !character.isImport }, name))
  const switches = [
    ...numbers.ticked.filter(({ name }) => boxesThatCount.has(name)),
    ...numbers.counted.map(({ name, on }) => ({ name, on, label: upperFirst(saySituation(name)) })),
  ]
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-muted-foreground">
      Counted against
      <SelectField
        label="Counted against"
        choices={numbers.enemies.map(nameEnemy)}
        value={plan.enemy ?? numbers.enemy}
        onChange={(enemy) => change({ enemy })}
      />
      {switches.length > 0 && 'with'}
      {switches.map(({ name, label, on }) => (
        <Label key={name} className="gap-2 font-normal text-foreground">
          <Switch checked={on} onCheckedChange={() => flip(name)} />
          {label}
        </Label>
      ))}
      <span className="ml-auto flex items-center gap-3 max-md:ml-0">
        Resistance penalty
        <SelectField
          label="Resistance penalty"
          choices={ACTS.map((label, index) => ({ value: index + 1, label }))}
          value={plan.act ?? numbers.act}
          onChange={(act) => change({ act })}
        />
      </span>
    </div>
  )
}
