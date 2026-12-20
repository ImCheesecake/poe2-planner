import { useAllCharacters } from '@/features/characters/useAllCharacters'
import { POB_VERSION } from '@/engine/version'

export function Footer() {
  const { characters, problem } = useAllCharacters()
  const follows = characters.some(({ isImport }) => isImport)
  return (
    <footer className="mt-auto flex flex-wrap justify-between gap-x-6 gap-y-0.5 px-4 pt-[5px] pb-1.5 text-xs text-muted-foreground">
      <span>
        Numbers from PoB2 {POB_VERSION}.
        {follows && ' A new import there shows up here when you come back to this page.'}
        {problem && ` ${problem}`}{' '}
        <a href="licenses.txt" className="underline-offset-2 hover:text-foreground hover:underline">
          Licences
        </a>
      </span>
      <span>This product isn't affiliated with or endorsed by Grinding Gear Games in any way.</span>
    </footer>
  )
}
