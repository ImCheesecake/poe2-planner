import { useState } from 'react'
import { partsOfList, useAnswerInParts, useNumbersWith } from '@/build/answers'
import { useBuild, useChangeTests } from '@/build/build'
import { NEW_SOCKETS } from '@/build/skills'
import { GemPicture } from '@/components/Sprite'
import { Button } from '@/components/ui/button'
import { extraSkills, makeTest, skillInstead, supportsOn, without } from '@/domain/tests'
import { search, sentences } from '@/domain/words'
import { moveOnto } from '@/domain/moves'
import { prefixOf, skillPartsOf } from '@/domain/numbers'
import type { SkillOption } from '@/engine/types'
import { useOpenSupports } from '@/features/skills/useOpenSupports'
import { changePage } from '@/stores/page'
import { useListView, useOrder, useSortBy } from './list/columns'
import { DamageOf } from './list/DamageOf'
import { MeasuredWith } from './list/MeasuredWith'
import { useSetNote } from './list/set-note'
import { ListColumns, OptionHeads } from './list/OptionHeads'
import { FoldedGroup, OptionGroup } from './list/OptionGroup'
import { Measuring, NothingFound, OptionHeader, OptionList, OptionSearch } from './list/OptionList'
import { SkillOptionRow } from './SkillOptionRow'
import { SkillTabs } from './SkillTabs'

const PARTS = 8

/**
 * Another skill in the place of one of yours. Each is measured on the one it replaces, as the table measures it once you
 * test it, unless that one does no damage: then on the skills whose damage you picked.
 */
export function SkillInsteadOptions({ instead }: { instead: string }) {
  const build = useBuild()
  const { tests } = build
  const changeTests = useChangeTests()
  const tested = skillInstead(tests, instead)
  const name = tested?.name ?? instead
  const others = without(tests, tested, ...supportsOn(tests, name), ...supportsOn(tests, instead))
  const about = partsOfList(build, instead).length ? instead : undefined
  const stop = () => changeTests(others)
  const setNote = useSetNote(others, about)
  return (
    <OptionList>
      <OptionHeader
        title={`Instead of ${instead}`}
        note={sentences([
          'Each is measured in its place, with the supports it can take over.',
          setNote,
        ])}
        picture={<GemPicture name={name} className="size-11 rounded-[5px]" />}
      >
        {tested && (
          <Button variant="testing" onClick={stop}>
            Back to {instead}
          </Button>
        )}
      </OptionHeader>
      <SkillTabs skill={name} value="skill" />
      <MeasuredWith tests={others} about={about}>
        <SkillGroups
          tested={tested?.name}
          others={others}
          instead={instead}
          about={about}
          title="With the supports that fit"
          restTitle="No number in PoB2, or they need another weapon"
          onStop={stop}
          onTest={({ id, name: next }) =>
            changeTests([
              ...others,
              makeTest({ name: next, change: { kind: 'skill', gem: id, instead } }),
            ])
          }
        />
      </MeasuredWith>
    </OptionList>
  )
}

const openExtraSkill = (name?: string) =>
  changePage({ selection: { kind: 'extraSkill', tested: name } })

/** One more skill next to yours. It has a place of its own, so another one from this list replaces it. */
export function ExtraSkillOptions({ tested }: { tested?: string }) {
  const { tests } = useBuild()
  const changeTests = useChangeTests()
  const test = extraSkills(tests).find(({ name }) => name === tested)
  const others = without(tests, test, ...(test ? supportsOn(tests, test.name) : []))
  return (
    <OptionList>
      <OptionHeader
        title="One more skill"
        note={`What it does to your numbers. It gets ${NEW_SOCKETS} sockets.`}
      >
        {test && <SkillLinks name={test.name} />}
      </OptionHeader>
      <DamageOf />
      <MeasuredWith tests={others}>
        <SkillGroups
          tested={test?.name}
          others={others}
          title="Change your numbers"
          restTitle="Change none of your numbers"
          onStop={() => {
            changeTests(others)
            openExtraSkill()
          }}
          onTest={({ id, name }) => {
            changeTests([...others, makeTest({ name, change: { kind: 'skill', gem: id } })])
            openExtraSkill(name)
          }}
        />
      </MeasuredWith>
    </OptionList>
  )
}

function SkillLinks({ name }: { name: string }) {
  const openSupports = useOpenSupports()
  return (
    <Button variant="outline" onClick={() => openSupports(name)}>
      Supports for {name}
    </Button>
  )
}

interface SkillGroupsProps {
  tested?: string
  others: Parameters<typeof without>[0]
  instead?: string
  /** The skill the rows are measured on, when that isn't the main one. */
  about?: string
  title: string
  restTitle: string
  onStop: () => void
  onTest: (skill: SkillOption) => void
}
function SkillGroups(props: SkillGroupsProps) {
  const { tested, others, instead, about, title, restTitle, onStop, onTest } = props
  const build = useBuild()
  const [typed, setTyped] = useState('')
  const all = useAnswerInParts('others', { on: instead }, PARTS, { tests: others, about })
  const listSet = useNumbersWith(others, about)?.set
  const matches = search(typed)
  const fits = ({ name, tags, text }: SkillOption) =>
    !matches || matches([name, tags, text].join('\n'))
  // In the place of one of yours, its numbers are those of that place, in the columns of the one there now.
  const there = tested ?? instead
  const onto =
    there &&
    (instead
      ? partsOfList(build, there)[0]
      : skillPartsOf(build.picked).find((part) => part.skill === there))
  const placed = (skill: SkillOption): SkillOption =>
    onto ? moveOnto(skill, skill.name, onto) : skill
  const found = all.answers
    .flatMap(({ skills = [] }) => skills)
    .filter(fits)
    .map(placed)
  const rest = all.answers.flatMap((answer) => answer.rest ?? []).filter(fits)
  const view = useListView(found, { skill: onto ? onto.skill : undefined })
  const order = useOrder(view)
  const damage = onto && `${prefixOf(onto)}damage`
  const hasColumn = !!damage && view.columns.includes(damage)
  // Damage of another kind, like a hit in place of damage a second, has no place in the order of that column.
  const sortBy = useSortBy(view)
  const isApart = (skill: SkillOption) =>
    !!damage && sortBy === damage && skill.diff?.[damage] === undefined
  const byOrder = (a: SkillOption, b: SkillOption) =>
    Number(isApart(a)) - Number(isApart(b)) || order(a, b)
  const rowsOf = (skills: SkillOption[]) =>
    skills.map((skill) => (
      <SkillOptionRow
        key={skill.id}
        skill={skill}
        isTested={skill.name === tested}
        isInColumn={hasColumn && skill.diff?.[damage] !== undefined}
        own={onto ? prefixOf(onto) : `${skill.name}|`}
        listSet={listSet}
        onPick={() => (skill.name === tested ? onStop() : onTest(skill))}
      />
    ))
  return (
    <ListColumns view={view}>
      <OptionSearch label="Find a skill or what it does" value={typed} onChange={setTyped} />
      <OptionHeads rows={found} />
      <OptionGroup title={title}>{rowsOf(found.toSorted(byOrder))}</OptionGroup>
      {all.isDone && (
        <FoldedGroup title={restTitle} what="skill" isOpen={!!typed}>
          {rowsOf(rest.toSorted((a, b) => a.name.localeCompare(b.name)))}
        </FoldedGroup>
      )}
      {typed && all.isDone && !found.length && !rest.length && <NothingFound typed={typed} />}
      <Measuring>
        {all.error ?? (!all.isDone && `Measuring every skill you could use: ${all.percent}%.`)}
      </Measuring>
    </ListColumns>
  )
}
