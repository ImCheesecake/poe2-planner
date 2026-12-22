import { skillsInUse } from '@/domain/skills-in-use'
import { cn } from 'cn'
import { useBuild } from '@/build/build'
import { ChangeText } from '@/components/ChangeText'
import { GemPicture } from '@/components/Sprite'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { costsOf } from '@/domain/costs'
import {
  isSamePart,
  prefixOf,
  subtract,
  writeChange,
  writeValue,
  type SkillNumbers,
} from '@/domain/numbers'
import { upperFirst } from '@/domain/words'
import { Measuring, OptionHeader, OptionList } from '@/features/options/list/OptionList'
import { skillsToSay } from '@/features/sheet/skills-to-say'
import { useOpenSupports } from './useOpenSupports'

/** What tells skills apart, by PoB2's keys. A column shows when one of your skills has it. */
const COLUMNS = [
  { key: 'damage', name: 'Damage' },
  { key: 'AverageHit', name: 'One hit' },
  { key: 'Speed', name: 'Cast or attack rate' },
  { key: 'CritChance', name: 'Crit chance' },
]
/** The average hit of a skill counted by the hit is its damage once more. */
const valueIn = (part: SkillNumbers, key: string) =>
  key === 'AverageHit' && part.per === 'hit' ? undefined : part.now[prefixOf(part) + key]

const CELL = 'px-2 py-1.5 text-right tabular-nums'

/** What each skill you use does, every one the same way: which of them matters is up to you. */
export function SkillsOverview() {
  const build = useBuild()
  const { me, skills, before = [] } = build
  const said = skillsToSay(build)
  const used = new Set(skillsInUse(me.skills).map(({ name }) => name))
  const own = (skills ?? []).filter(
    (part) => said.has(part.skill) && part.now[`${prefixOf(part)}damage`]
  )
  const columns = COLUMNS.filter(({ key }) => own.some((part) => valueIn(part, key)))
  const hasCosts = own.some((part) => costsOf(part).length)
  const quiet = me.skills.filter(
    ({ name }) => used.has(name) && !own.some(({ skill }) => skill === name)
  )
  return (
    <OptionList>
      <OptionHeader
        title="What your skills do"
        note="Pick a skill to test its supports, or another skill in its place."
      />
      {!skills && <Measuring>Measuring every skill.</Measuring>}
      {own.length > 0 && (
        <Table className="text-[1rem]">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="h-auto pb-1 text-sm font-normal">Skill</TableHead>
              {columns.map(({ key, name }) => (
                <TableHead key={key} className="h-auto pb-1 text-right text-sm font-normal">
                  {name}
                </TableHead>
              ))}
              {hasCosts && (
                <TableHead className="h-auto pb-1 text-right text-sm font-normal">Cost</TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {own.map((part, index) => (
              <PartRow
                key={prefixOf(part)}
                part={part}
                before={before.find((each) => isSamePart(each, part))}
                columns={columns.map(({ key }) => key)}
                hasCosts={hasCosts}
                isFirst={own[index - 1]?.skill !== part.skill}
              />
            ))}
          </TableBody>
        </Table>
      )}
      {skills && quiet.length > 0 && <QuietSkills names={quiet.map(({ name }) => name)} />}
    </OptionList>
  )
}

interface PartRowProps {
  part: SkillNumbers
  before?: SkillNumbers
  columns: string[]
  hasCosts: boolean
  /** The first part of its skill, which carries the name. */
  isFirst: boolean
}
function PartRow({ part, before, columns, hasCosts, isFirst }: PartRowProps) {
  const { names } = useBuild()
  const openSupports = useOpenSupports()
  const { skill, partName, per, minion, now } = part
  const prefix = prefixOf(part)
  const isComparable = before && before.per === per
  const diff = isComparable ? subtract(now, before.now, names.infoOf) : {}
  const hasParts = partName && partName.toLowerCase() !== skill.toLowerCase()
  return (
    <TableRow className={cn('border-0', isFirst && 'border-t border-border/50')}>
      <TableHead scope="row" className="h-auto px-2 py-1.5 font-normal whitespace-normal">
        <button
          type="button"
          className="flex tappable min-h-8 items-center gap-2.5 text-left hover:text-white"
          onClick={() => openSupports(skill)}
        >
          <span className="size-8 shrink-0">
            {isFirst && <GemPicture name={skill} className="size-8 rounded-[5px]" />}
          </span>
          <span className="leading-tight">
            {isFirst && skill}
            {hasParts && (
              <span className={cn(isFirst && 'block text-sm text-muted-foreground')}>
                {upperFirst(partName)}
              </span>
            )}
          </span>
        </button>
      </TableHead>
      {columns.map((key) => {
        const id = prefix + key
        const info = names.infoOf(id)
        const value = valueIn(part, key)
        return (
          <TableCell key={key} className={CELL}>
            {info && value ? writeValue(info, value) : ''}
            {key === 'damage' && (
              <span className="text-sm text-muted-foreground">
                {minion ? ' a minion' : ''} a {per}
              </span>
            )}
            {info && (
              <span className="block text-sm empty:hidden">
                <ChangeText change={writeChange(info, diff[id])} />
              </span>
            )}
          </TableCell>
        )
      })}
      {hasCosts && (
        <TableCell className={CELL}>
          {isFirst &&
            costsOf(part).map((cost) => (
              <span key={cost} className="block">
                {cost}
              </span>
            ))}
        </TableCell>
      )}
    </TableRow>
  )
}

/** Skills that help in another way. What they do is in the numbers of your character. */
function QuietSkills({ names }: { names: string[] }) {
  const openSupports = useOpenSupports()
  return (
    <section className="pt-4">
      <h3 className="text-lg">No damage of their own</h3>
      <p className="pb-1.5 text-sm text-muted-foreground">
        What they give is in the numbers of your character, as far as PoB2 counts it.
      </p>
      <ul className="flex flex-wrap gap-x-5 gap-y-1">
        {names.map((name) => (
          <li key={name}>
            <button
              type="button"
              className="flex tappable min-h-8 items-center gap-2 hover:text-white"
              onClick={() => openSupports(name)}
            >
              <GemPicture name={name} className="size-7 rounded-[4px]" />
              {name}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
