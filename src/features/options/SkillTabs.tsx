import { useBuild } from '@/build/build'
import { placeOfSkill } from '@/build/skills'
import { ToggleButtons } from '@/components/ToggleButtons'
import { openPlace } from './open-place'

type Tab = 'supports' | 'skill'
/** Whether you change the supports of a skill or put another skill in its place. */
export function SkillTabs({ skill, value }: { skill: string; value: Tab }) {
  const { me, tests } = useBuild()
  const open = (next: Tab) =>
    openPlace(
      next === 'supports' ? { kind: 'supports', skill } : placeOfSkill({ me, tests }, skill)
    )
  return (
    <ToggleButtons
      label="What to change"
      className="mb-2"
      value={value}
      onChange={(next) => next !== value && open(next)}
      choices={[
        { value: 'supports', label: 'Supports' },
        { value: 'skill', label: 'Another skill instead' },
      ]}
    />
  )
}
