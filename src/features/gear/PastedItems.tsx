import { cn } from 'cn'
import { XIcon } from 'lucide-react'
import { useLooseItems } from '@/build/answers'
import { useBuild } from '@/build/build'
import { ChangeText } from '@/components/ChangeText'
import { ItemImage } from '@/components/ItemImage'
import { NameAndNote } from '@/components/NameAndNote'
import { Status } from '@/components/Panel'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { itemPicture } from '@/domain/pictures'
import { movesOf } from '@/domain/moves'
import { writeChange } from '@/domain/numbers'
import { count, sayNotCounted, sayShortage } from '@/domain/words'
import type { MeasuredItem } from '@/engine/item-answers'
import { openPlace } from '@/features/options/open-place'
import { useDimmed } from '@/features/tree/useDimmed'
import { changePage, usePage, type PastedItem } from '@/stores/page'
import { pointing } from '@/stores/pointed'
import { PastedCard } from './ItemCard'
import { forgetItem, looksLikeItem, usePasteItem } from './useItemTests'

const NOT_AN_ITEM = "That isn't an item. Hover one in the game and press Ctrl+C."

/** What you pasted from the game, in the slot where it does most. */
export function PastedItems() {
  const pasted = usePage((page) => page.pasted)
  const note = usePage((page) => page.note)
  const pasteItem = usePasteItem()
  const measured = useLooseItems(pasted.map(({ text }) => ({ text })))
  return (
    <section
      aria-label="Items from the game"
      className="panel in-data-[view=tree]:hidden min-[860px]:max-lg:col-span-full"
    >
      <div className="mb-2 flex min-h-8 items-center">
        <h2 className="text-2xl">
          <label htmlFor="paste">Items from the game</label>
        </h2>
      </div>
      <Textarea
        id="paste"
        placeholder="Ctrl+C in the game, Ctrl+V here"
        value=""
        className="h-9 min-h-9 resize-none"
        onChange={({ target: { value } }) =>
          looksLikeItem(value)
            ? void pasteItem(value)
            : changePage({ note: value.trim() ? NOT_AN_ITEM : '' })
        }
      />
      <Status className="pt-1.5">{note}</Status>
      {pasted.length === 0 ? (
        <p className="pt-1.5 text-sm text-muted-foreground">
          Hover an item in the game, press Ctrl+C, and paste it anywhere on this page. It goes in
          its slot and stays in this list.
        </p>
      ) : (
        <div
          aria-hidden
          className="grid justify-items-end pt-1.5 pr-8.5 text-sm leading-tight text-muted-foreground"
        >
          <span>Damage</span>
          <span>Survival</span>
        </div>
      )}
      <ul className="mt-1.5">
        {pasted.map((item, index) => (
          <PastedRow key={item.id} item={item} measured={measured[index]} />
        ))}
      </ul>
    </section>
  )
}

function sayAbout(item?: MeasuredItem) {
  if (!item) return 'Measuring'
  const unread = item.lines.filter((line) => line.unread).length
  return [
    item.type + (item.points ? `, ${count(item.points, 'point')} away` : ''),
    item.short.length ? sayShortage(item.short) : item.tooHigh && `from level ${item.level}`,
    sayNotCounted(unread),
  ]
    .filter(Boolean)
    .join('. ')
}

function PastedRow({ item, measured }: { item: PastedItem; measured?: MeasuredItem }) {
  const { tests, picked, names } = useBuild()
  const pasteItem = usePasteItem()
  const isDimmed = useDimmed(item.text)
  const moved = measured ? movesOf(measured, picked, names).slice(0, 2) : []
  const tested = tests.find((test) => test.pasted === item.id)
  const name = measured?.name ?? item.text.match(/Rarity: .*\n(.*)/)?.[1] ?? 'Item'
  const picture = measured && itemPicture(measured.name, measured.on)
  return (
    <li className="flex items-center">
      <button
        type="button"
        aria-pressed={!!tested}
        onClick={() =>
          tested?.change.kind === 'item'
            ? openPlace({ kind: 'item', slot: tested.change.slot })
            : void pasteItem(item.text)
        }
        className={cn(
          'grid min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2.5 rounded-md px-1 py-[5px] text-left hover:bg-secondary aria-pressed:bg-accent',
          isDimmed && 'opacity-28'
        )}
        {...pointing({ card: <PastedCard text={item.text} /> })}
      >
        <span className="flex size-10.5 items-center justify-center overflow-hidden rounded-[5px] border border-rare-edge bg-rare-edge/22 2xl:size-14">
          {picture ? (
            <ItemImage picture={picture} className="max-h-full" />
          ) : (
            <span className="text-xs text-muted-foreground">{measured?.type}</span>
          )}
        </span>
        <NameAndNote name={name} note={sayAbout(measured)} />
        <span className="grid justify-items-end leading-tight">
          {moved.map((id) => (
            <span key={id}>
              <ChangeText change={writeChange(names.infoOf(id)!, measured?.diff?.[id])} />{' '}
              <span className="text-muted-foreground">{names.nameOf(id).name}</span>
            </span>
          ))}
        </span>
      </button>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Remove ${name}`}
        onClick={() => forgetItem(item.id)}
      >
        <XIcon />
      </Button>
    </li>
  )
}
