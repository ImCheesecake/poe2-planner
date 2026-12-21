import { ToggleButtons } from '@/components/ToggleButtons'
import { Button } from '@/components/ui/button'
import { Toggle } from '@/components/ui/toggle'
import { useBuild } from '@/build/build'
import { shortDate } from '@/domain/words'
import type { Character } from '@/stores/characters'
import { changePage, usePage, type View } from '@/stores/page'
import { startAdding, startUpdating, useAdding } from './add-character'
import { CharacterTabs } from './CharacterTabs'
import { RemoveCharacter } from './RemoveCharacter'
import { RenameCharacter } from './RenameCharacter'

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
  const { character } = useBuild()
  const view = usePage((page) => page.view)
  return (
    <>
      <ToggleButtons
        label="What to test"
        size="lg"
        choices={VIEWS}
        value={view}
        onChange={(next) => changePage({ view: next, selection: null })}
      />
      <span className="ml-auto flex items-center gap-2.5 text-sm text-muted-foreground max-md:ml-0">
        {character.isImport ? 'Imported' : 'Added'} {shortDate(character.time)}
        {!character.isImport && (
          <>
            <RenameCharacter character={character} />
            <Button variant="outline" onClick={() => startUpdating(character)}>
              Update
            </Button>
            <RemoveCharacter character={character} />
          </>
        )}
      </span>
    </>
  )
}
