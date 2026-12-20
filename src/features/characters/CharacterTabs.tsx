import { Toggle } from '@base-ui/react/toggle'
import { NameAndNote } from '@/components/NameAndNote'
import { classPicture } from '@/domain/pictures'
import type { Character } from '@/stores/characters'
import { openCharacter } from '@/stores/page'
import { stopAdding } from './add-character'

/** With many characters the row scrolls, and the one that is open has to be in view. */
const showInRow = (tab: HTMLElement | null) => {
  const row = tab?.parentElement
  if (!tab || !row) return
  const [own, all] = [tab.getBoundingClientRect(), row.getBoundingClientRect()]
  row.scrollLeft += Math.min(0, own.left - all.left) + Math.max(0, own.right - all.right)
}

export const CharacterTabs = ({ characters, open }: { characters: Character[]; open: string }) => (
  <nav aria-label="Characters" className="flex max-w-full [scrollbar-width:thin] scrolls">
    {characters.map((character) => {
      const isOpen = character.id === open
      return (
        <Toggle
          key={character.id}
          ref={isOpen ? showInRow : undefined}
          pressed={isOpen}
          onPressedChange={() => {
            stopAdding()
            openCharacter(character.id)
          }}
          className="group flex min-h-13.5 shrink-0 items-center gap-2.5 rounded-xl border border-transparent pr-5 pl-2.5 text-left text-muted-foreground hover:text-white aria-pressed:border-border aria-pressed:bg-card aria-pressed:text-foreground max-md:pr-3 max-md:pl-1.5"
        >
          <img
            src={classPicture(character.ascendancy || character.class)}
            alt=""
            className="size-10.5 object-cover max-md:size-8"
          />
          <NameAndNote
            name={character.name}
            note={character.about}
            nameClass="font-heading text-xl group-aria-pressed:text-primary max-md:text-lg"
          />
        </Toggle>
      )
    })}
  </nav>
)
