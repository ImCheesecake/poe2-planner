import { useBuild } from '@/build/build'
import { PanelHeader, Status } from '@/components/Panel'
import { GemPicture } from '@/components/Sprite'
import type { SkillRows } from '@/domain/sheet'
import { Assumptions } from '@/features/numbers/Assumptions'
import { ChooseNumbers } from '@/features/numbers/ChooseNumbers'
import { footnotesOf } from '@/features/numbers/footnotes'
import { usePage } from '@/stores/page'
import { SheetRows, SheetSection } from './SheetRows'
import { useSheet } from './useSheet'

const SkillDamage = ({ skill, rows }: SkillRows) => (
  <div className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-2 pt-1 pb-1.5">
    <span className="pt-0.5">
      <GemPicture name={skill} className="size-7 rounded-[4px]" />
    </span>
    <div>
      <h4 className="leading-tight text-gem">{skill}</h4>
      <SheetRows rows={rows} />
    </div>
  </div>
)

/** Your whole character, in view while you change one thing: what has to be enough, what keeps you alive, what you deal. */
export function CharacterSheet() {
  const build = useBuild()
  const { numbers, error, character } = build
  const selection = usePage((page) => page.selection)
  const sheet = useSheet()
  return (
    <section aria-label="Your character" className="panel">
      <PanelHeader title="Character" className="mb-1">
        <span className="ml-auto">{numbers && <ChooseNumbers />}</span>
      </PanelHeader>
      <Status className="text-worse">{error}</Status>
      {!sheet && !error && (
        <Status className="text-muted-foreground">
          Opening {character.name} in PoB2. That takes about ten seconds, or half a minute for a
          large build.
        </Status>
      )}
      {sheet && (
        <>
          <SheetSection title="Has to be enough">
            <SheetRows rows={sheet.limits} />
          </SheetSection>
          <SheetSection title="Staying alive">
            <SheetRows rows={sheet.survival} />
          </SheetSection>
          <SheetSection title="Damage">
            {sheet.damage?.map((skill) => (
              <SkillDamage key={skill.skill} {...skill} />
            ))}
            {!sheet.damage && <p className="text-muted-foreground">Measuring every skill.</p>}
            {sheet.damage?.length === 0 && (
              <p className="text-muted-foreground">PoB2 has no damage number for your skills.</p>
            )}
          </SheetSection>
          {sheet.others.length > 0 && (
            <SheetSection title="Numbers you added">
              <SheetRows rows={sheet.others} />
            </SheetSection>
          )}
        </>
      )}
      {numbers && (
        <SheetSection title="Counted against">
          <Assumptions numbers={numbers} />
          <p className="pt-2 text-sm text-muted-foreground">{footnotesOf(build, selection)}</p>
        </SheetSection>
      )}
    </section>
  )
}
