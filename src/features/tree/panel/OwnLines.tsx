import { useBuild } from '@/build/build'
import { ROMAN } from '@/domain/game'
import { linesOfTree, type TreeGroup } from '@/domain/tree-lines'
import { count } from '@/domain/words'
import { ListNote } from '@/features/options/list/OptionList'
import { lighting } from '@/stores/lit'
import { isHeld, standingOf } from '../model'
import { useTree } from '../tree-context'

/** What the nodes you have say, each stat added up. Also with the nodes you test. */
export function useOwnLines(): TreeGroup[] {
  const { state } = useTree()
  if (!state) return []
  const held = [...state.model.nodes.values()].flatMap((node) => {
    const standing = standingOf(state.standings, node)
    return node.isReal && isHeld(standing)
      ? [{ id: node.id, lines: node.lines, set: standing.set }]
      : []
  })
  return linesOfTree(held)
}

export const LineList = ({ lines }: Pick<TreeGroup, 'lines'>) => (
  <ul>
    {lines.map(({ text, set, nodes }) => (
      <li
        key={`${set} ${text}`}
        tabIndex={0}
        className="flex items-baseline justify-between gap-3 rounded-sm px-1.5 leading-snug hover:bg-secondary"
        {...lighting(nodes)}
      >
        <span className="whitespace-pre-line text-modifier">
          {text}
          {set > 0 && (
            <span className="text-sm text-muted-foreground"> weapon set {ROMAN[set - 1]}</span>
          )}
        </span>
        {nodes.length > 1 && (
          <span className="shrink-0 text-sm text-muted-foreground">{nodes.length} nodes</span>
        )}
      </li>
    ))}
  </ul>
)

export function OwnLines() {
  const { tests } = useBuild()
  const groups = useOwnLines()
  return (
    <section className="pt-3">
      <h3 className="text-lg">
        What your tree gives you{' '}
        <span className="font-sans text-sm text-muted-foreground">
          {tests.length > 0 && 'with what you try. '}Point at a line to see its nodes.
        </span>
      </h3>
      {groups.map(({ theme, lines }) => (
        <section key={theme} className="pt-2">
          <h4 className="px-1.5 text-primary">
            {theme}{' '}
            <span className="text-sm text-muted-foreground">
              {count(new Set(lines.flatMap(({ nodes }) => nodes)).size, 'node')}
            </span>
          </h4>
          <LineList lines={lines} />
        </section>
      ))}
      <ListNote>
        A stat with a condition only counts while that is true. The +5 of an attribute node is the
        attribute it was given.
      </ListNote>
    </section>
  )
}
