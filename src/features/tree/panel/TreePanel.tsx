import { useBuild } from '@/build/build'
import { SearchField } from '@/components/SearchField'
import { count, search, sentences } from '@/domain/words'
import { POINTS } from '@/domain/game'
import { Measuring, OptionHeader, OptionList } from '@/features/options/list/OptionList'
import { changePage, usePage } from '@/stores/page'
import { useTree } from '../tree-context'
import { NodesFound } from './NodesFound'
import { OwnLines } from './OwnLines'
import { ThemeButtons } from './ThemeButtons'
import { useThemes } from './useThemes'

/** What your tree gives you, and what else is on it by what it does. What to go for is up to you. */
export function TreePanel() {
  const { numbers } = useBuild()
  const { state } = useTree()
  const find = usePage((page) => page.find)
  const theme = usePage((page) => page.theme)
  const themes = useThemes()
  const isLooking = !!theme || !!search(find)
  const { normal = 0, red = 0, green = 0 } = numbers?.points ?? {}
  return (
    <OptionList>
      <OptionHeader
        title="Passive tree"
        note={sentences([
          `${count(normal, 'point')} used.`,
          red > 0 && `${count(red, POINTS.red.one)}.`,
          green > 0 && `${count(green, POINTS.green.one)}.`,
          'Pick a node on the tree to test it.',
        ])}
      />
      <SearchField
        label="Find on the tree"
        hint="Find a stat or a node"
        value={find}
        onChange={(typed) => changePage({ find: typed, theme: undefined })}
        className="mb-2 max-w-90"
      />
      {state && <ThemeButtons themes={themes} />}
      {!state && <Measuring>Reading the tree.</Measuring>}
      {state && (isLooking ? <NodesFound key={theme ?? find} /> : <OwnLines />)}
    </OptionList>
  )
}
