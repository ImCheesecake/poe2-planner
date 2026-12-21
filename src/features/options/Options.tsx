import { useBuild } from '@/build/build'
import { isItemBesideTree, usePage, type Selection } from '@/stores/page'
import { ItemOptions } from './items/ItemOptions'
import { NodeOptions } from './nodes/NodeOptions'
import { ExtraSkillOptions, SkillInsteadOptions } from './SkillOptions'
import { SupportOptions } from './supports/SupportOptions'

/** A list keeps what you typed in it while you stay in the same place. */
function keyOf(selection: Selection) {
  switch (selection.kind) {
    case 'supports':
      return `supports ${selection.skill}`
    case 'skill':
      return `skill ${selection.instead}`
    case 'extraSkill':
      return 'extraSkill'
    case 'item':
      return `item ${selection.slot} ${selection.tab ?? ''}`
  }
}

/** What could go in the place you clicked. Without one: the supports of the main skill, or the nodes near you. */
export function Options() {
  const { me, main } = useBuild()
  const view = usePage((page) => page.view)
  const chosen = usePage((page) => page.selection)
  const isOwn = chosen?.kind !== 'skill' || me.skills.some(({ name }) => name === chosen.instead)
  const selection = isOwn ? chosen : null
  if (view === 'tree' && !isItemBesideTree({ view, selection })) return <NodeOptions />
  const shown = selection ?? { kind: 'supports', skill: main }
  const key = keyOf(shown)
  switch (shown.kind) {
    case 'supports':
      return <SupportOptions key={key} skill={shown.skill} socket={shown.socket} />
    case 'skill':
      return <SkillInsteadOptions key={key} instead={shown.instead} />
    case 'extraSkill':
      return <ExtraSkillOptions key={key} tested={shown.tested} />
    case 'item':
      return <ItemOptions key={key} slot={shown.slot} tab={shown.tab} />
  }
}
