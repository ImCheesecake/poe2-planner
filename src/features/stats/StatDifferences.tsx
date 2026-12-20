import { cn } from 'cn'
import { useBuild, useChangeTests, type Build } from '@/build/build'
import { measurableSkills } from '@/build/skills'
import { PanelHeader, Status } from '@/components/Panel'
import { SelectField } from '@/components/SelectField'
import { Button } from '@/components/ui/button'
import { Toggle } from '@/components/ui/toggle'
import { saySituation } from '@/domain/situations'
import { changePage, usePage, type View } from '@/stores/page'
import { changePlan } from '@/stores/plans'
import { footnotesOf } from './footnotes'
import { problemsOf } from './problems'
import { StatTable } from './StatTable'

const LAST_STEP = 'Click one to test it. Tests add up here.'
const STEPS: Record<View, string[]> = {
  test: [
    'Click a skill, a support or an item you have.',
    'The list shows what could go there and what it changes.',
    LAST_STEP,
  ],
  tree: [
    'Choose which points to spend, below the tree.',
    'The list shows the nodes you can reach and what they change.',
    LAST_STEP,
  ],
}

/** The height stays the same, so nothing below jumps when you test something. */
export function StatDifferences({ className }: { className?: string }) {
  const build = useBuild()
  const { numbers, tests, error, character } = build
  const view = usePage((page) => page.view)
  const selection = usePage((page) => page.selection)
  const changeTests = useChangeTests()
  const isFresh = !tests.length
  return (
    <section
      aria-label="Stat differences"
      data-small-title
      className={cn(
        'flex h-81 flex-col panel [--digit:7px] [--first:190px] [--foot:29px] [--last:28px] [--pad:5px] max-[1400px]:[--first:150px] 2xl:h-[clamp(316px,28.5vh,420px)] 2xl:[--digit:9px] 2xl:[--first:300px] 2xl:[--foot:35px] 2xl:[--pad:8px]',
        'max-lg:sticky max-lg:top-0 max-lg:z-5 max-lg:h-58 max-lg:shadow-[0_8px_16px_var(--background)]',
        'max-md:h-[clamp(272px,42vh,380px)] max-md:px-2.5 max-md:py-2 max-md:[--first:140px] max-md:[--last:44px]',
        isFresh && 'max-md:static max-md:h-auto',
        className
      )}
    >
      <PanelHeader title="Stat differences" className="max-md:gap-x-2.5 max-md:gap-y-0.5">
        {(numbers || error) && <MeasuredSkill build={build} />}
        <Status className="text-worse max-md:order-3">{problemsOf(build)}</Status>
        <Situations build={build} />
        {!isFresh && (
          <Button
            variant="testing"
            className="ml-auto max-md:order-1 max-md:px-2"
            onClick={() => changeTests([])}
          >
            Stop testing everything
          </Button>
        )}
      </PanelHeader>
      <div className="min-h-0 flex-1 *:data-[slot=table-container]:max-h-full *:data-[slot=table-container]:scrolls">
        {!numbers && !error && (
          <Status className="text-muted-foreground">
            Opening {character.name} in PoB2. That takes about ten seconds.
          </Status>
        )}
        {numbers && !error && <StatTable numbers={numbers} />}
        {numbers && !error && isFresh && <Steps steps={STEPS[view]} />}
      </div>
      <p className="pt-1 text-sm text-muted-foreground max-md:hidden">
        {footnotesOf(build, selection)}
      </p>
    </section>
  )
}

function MeasuredSkill({ build }: { build: Build }) {
  const { character, setup, main, numbers, plan } = build
  const parts = numbers?.parts ?? []
  return (
    <div className="flex items-center gap-2 text-muted-foreground">
      Damage of
      <SelectField
        label="Damage of"
        choices={measurableSkills(build).map(({ own, name }) => ({ value: own, label: name }))}
        value={setup.skill}
        onChange={(skill) => {
          changePlan(character.id, { skill })
          changePage({ selection: null })
        }}
      />
      {parts.length > 0 && (
        <SelectField
          label="Which part of it"
          choices={parts.map(({ id, name }) => ({ value: id, label: name }))}
          value={plan.which[main] ?? 1}
          onChange={(part) => changePlan(character.id, { which: { ...plan.which, [main]: part } })}
        />
      )}
    </div>
  )
}

function Situations({ build: { character, numbers, plan } }: { build: Build }) {
  if (!numbers?.counted.length) return null
  const flip = (name: string) =>
    changePlan(character.id, {
      skip: plan.skip.includes(name)
        ? plan.skip.filter((other) => other !== name)
        : [...plan.skip, name],
    })
  return (
    <div className="flex flex-wrap items-center gap-2 text-muted-foreground max-md:order-2">
      Counted as if
      {numbers.counted.map(({ name, on }) => (
        <Toggle
          key={name}
          variant="outline"
          pressed={on}
          onPressedChange={() => flip(name)}
          title="Click to switch it off or on"
        >
          {saySituation(name)}
        </Toggle>
      ))}
    </div>
  )
}

const Steps = ({ steps }: { steps: string[] }) => (
  <ol className="flex flex-wrap gap-x-7.5 gap-y-2 px-1.5 pt-3.5 max-md:pt-2 2xl:text-lg">
    {steps.map((step, index) => (
      <li key={step} className="flex items-center gap-2.5">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-brass text-primary max-md:size-6">
          {index + 1}
        </span>
        {step}
      </li>
    ))}
  </ol>
)
