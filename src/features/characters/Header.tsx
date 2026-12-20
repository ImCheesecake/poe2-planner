import { SelectField } from '@/components/SelectField'
import { ToggleButtons } from '@/components/ToggleButtons'
import { Button } from '@/components/ui/button'
import { Toggle } from '@/components/ui/toggle'
import { useBuild } from '@/build/build'
import { ACTS } from '@/domain/game'
import { shortDate } from '@/domain/words'
import type { Character } from '@/stores/characters'
import { changePage, usePage, type View } from '@/stores/page'
import { changePlan } from '@/stores/plans'
import { startAdding, startUpdating, useAdding } from './add-character'
import { CharacterTabs } from './CharacterTabs'

const VIEWS: { value: View; label: string }[] = [
  { value: 'test', label: 'Skills and items' },
  { value: 'tree', label: 'Passive tree' },
]

interface HeaderProps {
  characters: Character[]
  open?: Character
  isComplete: boolean
}
export function Header({ characters, open, isComplete }: HeaderProps) {
  const { isOpen: isAdding, updates } = useAdding()
  if (!characters.length) return <h1 className="sr-only">Build planner</h1>
  const shown = isAdding ? updates?.id : open?.id
  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-1 py-1.5 pr-5 pl-2.5 max-md:px-2 max-md:pb-0">
      <h1 className="sr-only">Build planner</h1>
      <CharacterTabs characters={characters} open={shown ?? ''} />
      <Toggle variant="outline" pressed={isAdding && !updates} onPressedChange={startAdding}>
        Add a character
      </Toggle>
      {isComplete && <BuildTools />}
    </header>
  )
}

function BuildTools() {
  const { character, plan, numbers } = useBuild()
  const view = usePage((page) => page.view)
  const act = plan.act ?? numbers?.act
  return (
    <>
      <ToggleButtons
        label="What to test"
        size="lg"
        choices={VIEWS}
        value={view}
        onChange={(next) => changePage({ view: next, selection: null })}
      />
      {act && (
        <label className="ml-auto flex items-center gap-2 text-muted-foreground max-md:ml-0">
          Resistances as in
          <SelectField
            label="Resistances as in"
            choices={ACTS.map((label, index) => ({ value: index + 1, label }))}
            value={act}
            onChange={(next) => changePlan(character.id, { act: next })}
          />
        </label>
      )}
      <span className="flex items-center gap-2.5 text-sm text-muted-foreground">
        {character.isImport ? 'Imported' : 'Added'} {shortDate(character.time)}
        {!character.isImport && (
          <Button variant="outline" onClick={() => startUpdating(character)}>
            Update
          </Button>
        )}
      </span>
    </>
  )
}
