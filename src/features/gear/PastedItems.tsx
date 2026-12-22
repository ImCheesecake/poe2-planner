import { XIcon } from 'lucide-react'
import { useLooseItems } from '@/build/answers'
import { useBuild } from '@/build/build'
import { ItemImage } from '@/components/ItemImage'
import { NameAndNote } from '@/components/NameAndNote'
import { Status } from '@/components/Panel'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { itemPicture } from '@/domain/pictures'
import { count, headOfItem, sayNotCounted } from '@/domain/words'
import type { MeasuredItem } from '@/engine/item-answers'
import { Effects } from '@/features/options/list/Effects'
import { openPlace } from '@/features/options/open-place'
import { changePage, usePage, type PastedItem } from '@/stores/page'
import { pointing } from '@/stores/pointed'
import { PastedCard } from './ItemCard'
import { forgetItem, looksLikeItem, usePasteItem } from './useItemTests'

const MOST_MOVES = 3
const NOT_AN_ITEM = "That isn't an item. Hover one in the game and press Ctrl+C."

/** What you pasted from the game, each against what you wear now. */
export function PastedItems() {
  const pasted = usePage((page) => page.pasted)
  const note = usePage((page) => page.note)
  const pasteItem = usePasteItem()
  const measured = useLooseItems(pasted.map(({ text }) => ({ text })))
  return (
    <section aria-label="Items from the game" className="panel">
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
      ) : null}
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
    !item.short.length && item.tooHigh && `from level ${item.level}`,
    sayNotCounted(unread),
  ]
    .filter(Boolean)
    .join('. ')
}

function PastedRow({ item, measured }: { item: PastedItem; measured?: MeasuredItem }) {
  const { tests, numbers } = useBuild()
  const pasteItem = usePasteItem()

  const tested = tests.find((test) => test.pasted === item.id)
  const head = headOfItem(item.text)
  const name = measured?.name ?? head.name ?? 'Item'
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
        className="grid min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2.5 rounded-md px-1 py-[5px] text-left hover:bg-secondary aria-pressed:bg-accent"
        {...pointing({ card: <PastedCard text={item.text} /> })}
      >
        <span className="flex size-10.5 items-center justify-center overflow-hidden rounded-[5px] border border-rare-edge bg-rare-edge/22 2xl:size-14">
          {picture ? (
            <ItemImage picture={picture} className="max-h-full" />
          ) : (
            <span className="text-xs text-muted-foreground">{measured?.type}</span>
          )}
        </span>
        <span className="flex min-w-0 flex-col gap-1">
          <NameAndNote
            name={name}
            note={
              measured && head.isWhite ? `${measured.type}. A base to roll on` : sayAbout(measured)
            }
          />
          {measured && numbers && !head.isWhite && (
            <Effects change={measured} before={numbers.now} most={MOST_MOVES} />
          )}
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
