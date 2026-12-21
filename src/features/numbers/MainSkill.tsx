import { useBuild } from '@/build/build'
import { withMain } from '@/build/questions'
import { SelectField } from '@/components/SelectField'
import { groupName } from '@/domain/names'
import { doesDamage, isSamePart, prefixOf, renamed, skillPartsOf } from '@/domain/numbers'
import { changePlan } from '@/stores/plans'

/** The part of a skill your numbers start with, and the lists measure first. A code names one, and you can pick another. */
export function MainSkill() {
  const { character, me, setup, main, picked, extra, skills } = useBuild()
  if (!skills) return null
  const [now] = skillPartsOf([...picked, ...extra])
  const named = me.mainChosen && !character.isImport && { skill: me.main, part: me.mainPart ?? 1 }
  const parts = skills.filter((part) => doesDamage(part) || isSamePart(part, now))
  const pick = (prefix: string) => {
    const part = parts.find((each) => prefixOf(each) === prefix)
    if (!part) return
    // A skill you test in place of yours has its numbers under the ids of yours.
    const numbers = withMain(picked, part).map((id) => renamed(id, main, setup.skill))
    changePlan(character.id, { numbers })
  }
  return (
    <span className="flex items-center gap-2 text-muted-foreground">
      Main skill
      <SelectField
        label="Main skill"
        choices={parts.map((part) => ({
          value: prefixOf(part),
          label: groupName(part),
          side: isSamePart(part, named || undefined) ? 'In the code' : undefined,
        }))}
        value={now ? prefixOf(now) : null}
        onChange={pick}
      />
    </span>
  )
}
