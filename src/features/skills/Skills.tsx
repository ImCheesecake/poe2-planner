import { useBuild } from '@/build/build'
import { NEW_SOCKETS, supportsIn } from '@/build/skills'
import { PanelHeader } from '@/components/Panel'
import { Toggle } from '@/components/ui/toggle'
import { extraSkills, groupOf, isSkill, skillInstead } from '@/domain/tests'
import { textOfSkill } from '@/domain/words'
import type { OwnSkill } from '@/engine/types'
import { TextCard } from '@/features/card/Card'
import { openPlace } from '@/features/options/open-place'
import { usePage, type Selection } from '@/stores/page'
import { SkillRow } from './SkillRow'
import { SupportButtons } from './SupportButtons'

const useIsOpen = () => {
  const open = usePage((page) => page.selection)
  return (selection: Selection) => JSON.stringify(open) === JSON.stringify(selection)
}

/** The skills with their supports, with what you test in their place or next to them. */
export function Skills() {
  const { me, tests, numbers } = useBuild()
  const isAdding = usePage(({ selection: s }) => s?.kind === 'extraSkill' && !s.tested)
  const isOpen = useIsOpen()
  const known = new Set(tests.filter(isSkill).map(({ name }) => name))
  const brought = (numbers?.groups ?? []).filter((group) => group.new && !known.has(group.name))
  return (
    <section aria-label="Skills" className="min-w-0 panel in-data-[view=tree]:hidden">
      <PanelHeader title="Skills">
        <Toggle
          variant="outline"
          className="ml-auto"
          pressed={isAdding}
          onPressedChange={() => openPlace({ kind: 'extraSkill' })}
        >
          Test one more skill
        </Toggle>
      </PanelHeader>
      <ul className="divide-y">
        {me.skills.map((skill) => (
          <OwnSkillRow key={skill.name} skill={skill} />
        ))}
        {extraSkills(tests).map(({ name }) => {
          const place: Selection = { kind: 'extraSkill', tested: name }
          return (
            <SkillRow
              key={name}
              name={name}
              side="extra"
              isTested
              isOpen={isOpen(place)}
              onOpen={() => openPlace(place)}
            >
              <SupportButtons skill={name} known={Array(NEW_SOCKETS).fill('')} />
            </SkillRow>
          )
        })}
        {brought.map(({ name, level }) => (
          <SkillRow key={name} name={name} side={`Level ${level}`} isTested />
        ))}
      </ul>
    </section>
  )
}

function OwnSkillRow({ skill }: { skill: OwnSkill }) {
  const { tests, numbers } = useBuild()
  const isOpen = useIsOpen()
  const tested = skillInstead(tests, skill.name)
  const name = tested?.name ?? skill.name
  // A skill that comes with an item is gone while you test another item there.
  if (!tested && numbers && !groupOf(numbers.groups, skill.name))
    return <SkillRow name={name} side="Gone with its item" isGone />
  const supports: Selection = { kind: 'supports', skill: name }
  const instead: Selection = { kind: 'skill', instead: skill.name }
  return (
    <SkillRow
      name={name}
      side={tested ? `instead of ${skill.name}` : `Level ${skill.level || 1}`}
      isTested={!!tested}
      text={textOfSkill(skill)}
      brings={skill.gems.filter((gem) => !gem.support).map((gem) => gem.name)}
      card={
        <TextCard
          look="gem"
          name={skill.name}
          about={`Level ${skill.level || 1}`}
          text={skill.text}
          hints={['Pick to test its supports, or another skill instead']}
        />
      }
      isOpen={isOpen(supports) || isOpen(instead)}
      onOpen={numbers && (() => openPlace(supports))}
    >
      <SupportButtons skill={name} known={supportsIn(skill).map((gem) => gem.name)} />
    </SkillRow>
  )
}
