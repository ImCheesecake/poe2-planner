import { useState } from 'react'
import { useBuild } from '@/build/build'
import { Button } from '@/components/ui/button'
import { Toggle } from '@/components/ui/toggle'
import { changePage, usePage } from '@/stores/page'
import { SOCKETS } from '../find-nodes'
import type { CountedTheme } from './useThemes'

/** What to look for on the tree: first what your skills and defences can use, the rest after a click. */
export function ThemeButtons({ themes }: { themes: CountedTheme[] }) {
  const { character } = useBuild()
  const theme = usePage((page) => page.theme)
  const find = usePage((page) => page.find)
  const [isAll, setAll] = useState(false)
  const own = themes.filter(({ isOwn, name }) => isOwn || name === theme)
  const others = themes.filter((each) => !own.includes(each))
  const words = character.isImport ? character.words : []
  const pick = (name: string) =>
    changePage({ theme: theme === name ? undefined : name, find: '', selection: null })
  const button = (name: string, amount?: number) => (
    <Toggle
      key={name}
      variant="outline"
      size="sm"
      pressed={theme === name}
      onPressedChange={() => pick(name)}
    >
      {name}
      {amount !== undefined && <span className="text-muted-foreground">{amount}</span>}
    </Toggle>
  )
  return (
    <section className="mb-1">
      <h3 className="pb-1 text-lg">
        Look for{' '}
        <span className="font-sans text-sm text-muted-foreground">
          notables you don't have, by what your skills and defences use
        </span>
      </h3>
      <div className="flex flex-wrap gap-1.5">
        {words.map((word) => (
          <Toggle
            key={word}
            variant="outline"
            size="sm"
            pressed={find === word}
            onPressedChange={(isOn) => changePage({ find: isOn ? word : '', theme: undefined })}
          >
            {word}
          </Toggle>
        ))}
        {own.map(({ name, free }) => button(name, free))}
        {button(SOCKETS)}
        {isAll && others.map(({ name, free }) => button(name, free))}
        {others.length > 0 && (
          <Button variant="link" size="sm" className="underline" onClick={() => setAll(!isAll)}>
            {isAll ? 'Fewer' : `${others.length} more`}
          </Button>
        )}
      </div>
    </section>
  )
}
