import { useBuild } from '@/build/build'
import { ItemImage } from '@/components/ItemImage'
import { SearchField } from '@/components/SearchField'
import { GemPicture } from '@/components/Sprite'
import { Button } from '@/components/ui/button'
import { Toggle } from '@/components/ui/toggle'
import { itemPicture } from '@/domain/pictures'
import { count, search, textOfItem, textOfSkill } from '@/domain/words'
import { changePage, usePage } from '@/stores/page'
import { KEYSTONE, NOTABLE, standingOf } from './model'
import { pointsTo } from './reach'
import { useTree } from './tree-context'
import { useGoToNode } from './useGoToNode'

const CLOSEST = 3
const find = (typed: string) => changePage({ find: typed })

export function TreeSearch() {
  const typed = usePage((page) => page.find)
  const { character } = useBuild()
  const words = character.isImport ? character.words : []
  return (
    <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-col items-start gap-1.5 *:pointer-events-auto">
      <div className="flex max-w-full flex-wrap items-center gap-1.5 max-md:w-full">
        <SearchField
          label="Find in your build and on the tree"
          hint="Find in build and tree"
          value={typed}
          onChange={find}
          className="w-60 max-md:w-full"
        />
        {words.map((word) => (
          <Toggle
            key={word}
            variant="outline"
            pressed={typed === word}
            onPressedChange={(isOn) => find(isOn ? word : '')}
          >
            {word}
          </Toggle>
        ))}
      </div>
      <Found typed={typed} />
    </div>
  )
}

function Found({ typed }: { typed: string }) {
  const { me } = useBuild()
  const { state } = useTree()
  const goTo = useGoToNode()
  const matches = search(typed)
  if (!matches || !state?.hits) return null
  const hits = [...state.hits]
  const isOwn = (node: (typeof hits)[number]) => standingOf(state.standings, node).kind === 'taken'
  const own = hits.filter(isOwn)
  const closest = hits
    .filter((node) => !isOwn(node) && (node.type === NOTABLE || node.type === KEYSTONE))
    .flatMap((node) => {
      const points = pointsTo(state.reach, node)
      return points ? [{ node, points }] : []
    })
    .toSorted((a, b) => a.points - b.points)
    .slice(0, CLOSEST)
  const items = Object.values(me.items).filter((item) => matches(textOfItem(item)))
  const skills = me.skills.filter((skill) => matches(textOfSkill(skill)))
  const times = count(items.length + skills.length + own.length, 'time')

  return (
    <div
      aria-live="polite"
      className="flex w-80 max-w-full flex-col gap-2 rounded-md border border-input bg-card p-3"
    >
      <span>
        You have it {times}. On {count(hits.length - own.length, 'more node')} of the tree.
      </span>
      <span className="flex flex-wrap gap-1.5 empty:hidden">
        {items.map((item) => {
          const picture = itemPicture(item.name, item.on)
          return (
            picture && (
              <span key={item.name} role="img" aria-label={item.name} title={item.name}>
                <ItemImage picture={picture} className="size-7.5" />
              </span>
            )
          )
        })}
        {skills.map(({ name }) => (
          <span key={name} role="img" aria-label={name} title={name}>
            <GemPicture name={name} className="size-7.5" />
          </span>
        ))}
      </span>
      {closest.length > 0 && (
        <div className="flex flex-col">
          <span className="text-sm text-muted-foreground">Closest you don't have</span>
          {closest.map(({ node, points }) => (
            <Button
              key={node.id}
              variant="ghost"
              className="justify-between px-0"
              onClick={() => goTo(node, true)}
            >
              {node.name}
              <span className="text-sm text-muted-foreground">{count(points, 'point')}</span>
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}
