import { useBuild } from '@/build/build'
import { damageSkills, withSkill } from '@/build/questions'
import { Toggle } from '@/components/ui/toggle'
import { keptAs, skillPartsOf } from '@/domain/numbers'
import { changePlan } from '@/stores/plans'

/** The skills whose damage the lists show. As many as you like, or none. */
export function DamageOf() {
  const { character, me, picked, main, setup } = useBuild()
  const own = picked.map((id) => keptAs(id, main, setup.skill))
  const shown = new Set(skillPartsOf(own).map(({ skill }) => skill))
  const skills = me.skills.filter(
    (skill) => shown.has(skill.name) || damageSkills(me).includes(skill)
  )
  if (!skills.length) return null
  return (
    <div className="mb-2 flex flex-wrap items-center gap-1.5">
      <span className="pr-1 text-sm text-muted-foreground">Show the damage of</span>
      {skills.map(({ name, part }) => (
        <Toggle
          key={name}
          variant="outline"
          size="sm"
          pressed={shown.has(name)}
          onPressedChange={() =>
            changePlan(character.id, { numbers: withSkill(own, { skill: name, part }) })
          }
        >
          {name}
        </Toggle>
      ))}
    </div>
  )
}
