import { useState } from 'react'
import { useBuild } from '@/build/build'
import { startingNumbers } from '@/build/questions'
import { SearchField } from '@/components/SearchField'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { FieldLegend, FieldSet } from '@/components/ui/field'
import { Label } from '@/components/ui/label'
import { renamed, writeValue } from '@/domain/numbers'
import { search } from '@/domain/words'
import { changePlan } from '@/stores/plans'
import { pickGroups } from './pick-groups'

/** Which numbers the table shows, and the lists as columns. Saved for each character when the dialog closes. */
export function ChooseNumbers() {
  const { character, me, setup, main, picked, names, skills = [], you, numbers } = useBuild()
  const [draft, setDraft] = useState<string[]>([])
  const [typed, setTyped] = useState('')
  const [isAll, setAll] = useState(false)
  const groups = pickGroups({
    names,
    skills,
    main,
    you: numbers?.after ?? {},
    shown: you?.shown ?? [],
    isAll,
    picked: draft,
    matches: search(typed) ?? undefined,
  })
  const flip = (id: string) =>
    setDraft(draft.includes(id) ? draft.filter((other) => other !== id) : [...draft, id])
  const openOrClose = (isOpen: boolean) => {
    if (isOpen) return setDraft(picked)
    // A skill you test in place of yours has its numbers under the ids of yours.
    changePlan(character.id, { numbers: draft.map((id) => renamed(id, main, setup.skill)) })
    setTyped('')
  }

  return (
    <Dialog onOpenChange={openOrClose}>
      <DialogTrigger render={<Button variant="outline" />}>Choose numbers</DialogTrigger>
      <DialogContent className="max-h-[90dvh] grid-rows-[auto_auto_minmax(0,1fr)_auto] sm:max-w-6xl">
        <DialogHeader>
          <DialogTitle className="text-lg">Choose your numbers</DialogTitle>
          <DialogDescription>
            The table shows these. Every list can show them as columns and sort by them.
          </DialogDescription>
        </DialogHeader>
        <SearchField label="Find a number" value={typed} onChange={setTyped} className="max-w-80" />
        <div className="scrolls">
          <div className="columns-[16rem] gap-8">
            {groups.map(({ title, ids, values, about }) => (
              <FieldSet key={title} className="mb-5 break-inside-avoid gap-1.5">
                <FieldLegend className="text-primary">{title}</FieldLegend>
                {ids.map((id) => (
                  <Label key={id} className="gap-2.5 py-0.5 font-normal">
                    <Checkbox checked={draft.includes(id)} onCheckedChange={() => flip(id)} />
                    <span className="flex-1">{names.sayName(id, about)}</span>
                    <span className="text-muted-foreground tabular-nums">
                      {writeValue(names.infoOf(id)!, values[id]!)}
                    </span>
                  </Label>
                ))}
              </FieldSet>
            ))}
            {!groups.length && <p className="text-muted-foreground">No number is called that.</p>}
          </div>
          <p className="pt-2 text-muted-foreground">
            The groups and names are PoB2's, for this build. Pin bar fills in, and the other bars,
            are 100% divided by PoB2's buildup a hit times hits a second. To start, the table shows
            the main skill's damage, effective hit pool, life, energy shield, mana and resistances:
            a start, not a ranking.
          </p>
        </div>
        <DialogFooter className="sm:justify-start">
          <Button variant="ghost" onClick={() => setAll(!isAll)}>
            {isAll
              ? "Show only what PoB2's sidebar shows"
              : "Show every number PoB2's Calcs tab has"}
          </Button>
          <Button
            variant="outline"
            className="sm:ml-auto"
            onClick={() => setDraft(startingNumbers(me.main))}
          >
            Back to the start
          </Button>
          <DialogClose render={<Button />}>Done</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
