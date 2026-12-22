import { useBuild } from '@/build/build'
import { SideBySide } from '@/components/SideBySide'
import { ExtraSkillOptions, SkillInsteadOptions } from '@/features/options/SkillOptions'
import { SupportOptions } from '@/features/options/supports/SupportOptions'
import { usePage } from '@/stores/page'
import { Skills } from './Skills'
import { SkillsOverview } from './SkillsOverview'

export const SkillsView = () => (
  <SideBySide own={<Skills />}>
    <Shown />
  </SideBySide>
)

/** A list keeps what you typed in it while you stay in the same place. */
function Shown() {
  const { me } = useBuild()
  const selection = usePage((page) => page.selection)
  if (selection?.kind === 'supports')
    return (
      <SupportOptions key={selection.skill} skill={selection.skill} socket={selection.socket} />
    )
  if (selection?.kind === 'skill' && me.skills.some(({ name }) => name === selection.instead))
    return <SkillInsteadOptions key={selection.instead} instead={selection.instead} />
  if (selection?.kind === 'extraSkill') return <ExtraSkillOptions tested={selection.tested} />
  return <SkillsOverview />
}
