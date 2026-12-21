import { cn } from 'cn'
import { useBuild, useChangeTests } from '@/build/build'
import { PanelHeader, Status } from '@/components/Panel'
import { Button } from '@/components/ui/button'
import { usePage } from '@/stores/page'
import { Assumptions } from './Assumptions'
import { ChooseNumbers } from './ChooseNumbers'
import { footnotesOf } from './footnotes'
import { NumbersTable } from './NumbersTable'
import { problemsOf } from './problems'

/** The numbers you picked, what your tests do to them, and what they are counted against. */
export function YourNumbers({ className }: { className?: string }) {
  const build = useBuild()
  const { numbers, tests, error, character } = build
  const selection = usePage((page) => page.selection)
  const changeTests = useChangeTests()
  return (
    <section
      aria-label="Your numbers"
      className={cn(
        'flex flex-col gap-2 panel [--column:5.75rem] [--name:15rem] max-md:[--column:5rem] max-md:[--name:9rem]',
        'max-lg:sticky max-lg:top-0 max-lg:z-5 max-lg:max-h-[60dvh] max-lg:shadow-[0_8px_16px_var(--background)]',
        className
      )}
    >
      <PanelHeader title="Your numbers">
        <Status className="text-worse">{problemsOf(build)}</Status>
        <span className="ml-auto flex gap-2">
          {tests.length > 0 && (
            <Button variant="testing" onClick={() => changeTests([])}>
              Stop all tests
            </Button>
          )}
          {numbers && <ChooseNumbers />}
        </span>
      </PanelHeader>
      {numbers && <Assumptions numbers={numbers} />}
      {!numbers && !error && (
        <Status className="text-muted-foreground">
          Opening {character.name} in PoB2. That takes about ten seconds.
        </Status>
      )}
      {numbers && !error && (
        <div className="@container min-h-0 scrolls">
          <NumbersTable numbers={numbers} />
        </div>
      )}
      <p className="text-sm text-muted-foreground max-md:hidden">{footnotesOf(build, selection)}</p>
    </section>
  )
}
