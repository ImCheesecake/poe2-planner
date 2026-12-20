import { useState } from 'react'
import { useAnswerInParts } from '@/build/answers'
import { useBuild, useChangeTests } from '@/build/build'
import { measurableSkills, NEW_SOCKETS } from '@/build/skills'
import { GemPicture } from '@/components/Sprite'
import { Button } from '@/components/ui/button'
import { extraSkills, makeTest, skillInstead, supportsOn, without } from '@/domain/tests'
import { search } from '@/domain/words'
import type { SkillOption } from '@/engine/types'
import { useOpenSupports } from '@/features/skills/useOpenSupports'
import { changePage } from '@/stores/page'
import { changePlan } from '@/stores/plans'
import { MeasuredWith } from './list/MeasuredWith'
import { OptionHeads, orderOf, useRank } from './list/OptionHeads'
import { FoldedGroup, OptionGroup } from './list/OptionGroup'
import { Measuring, NothingFound, OptionHeader, OptionList, OptionSearch } from './list/OptionList'
import { SkillOptionRow } from './SkillOptionRow'

const PARTS = 8

/** Another skill in the place of one of yours. */
export function SkillInsteadOptions({ instead }: { instead: string }) {
  const { tests, main, setup } = useBuild()
  const changeTests = useChangeTests()
  const tested = skillInstead(tests, instead)
  const isMain = instead === setup.skill
  const name = tested?.name ?? instead
  const others = without(tests, tested, ...supportsOn(tests, name), ...supportsOn(tests, instead))
  const stop = () => changeTests(others)
  return (
    <OptionList>
      <OptionHeader
        title={`Instead of ${instead}`}
        note={
          isMain ? 'Measured with the supports it can take over' : `The numbers are about ${main}`
        }
        picture={<GemPicture name={name} className="size-11 rounded-[5px]" />}
      >
        {tested && (
          <Button variant="testing" onClick={stop}>
            Back to {instead}
          </Button>
        )}
        <SkillLinks name={name} />
      </OptionHeader>
      <MeasuredWith tests={others}>
        <SkillGroups
          tested={tested?.name}
          others={others}
          instead={instead}
          title={isMain ? 'With the supports that fit' : 'Change your numbers'}
          restTitle={
            isMain
              ? 'No damage number in PoB2, or they need another weapon'
              : 'Change no number in PoB2'
          }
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
  const { tests, main } = useBuild()
  const changeTests = useChangeTests()
  const test = extraSkills(tests).find(({ name }) => name === tested)
  const others = without(tests, test, ...(test ? supportsOn(tests, test.name) : []))
  return (
    <OptionList>
      <OptionHeader
        title="One more skill"
        note={`What it does for ${main}. It gets ${NEW_SOCKETS} sockets`}
      >
        {test && <SkillLinks name={test.name} />}
      </OptionHeader>
      <MeasuredWith tests={others}>
        <SkillGroups
          tested={test?.name}
          others={others}
          title="Change your numbers"
          restTitle="Change no number in PoB2"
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
  const build = useBuild()
  const openSupports = useOpenSupports()
  const measured = measurableSkills(build).find((each) => each.name === name)
  return (
    <>
      {measured && measured.own !== build.setup.skill && (
        <Button
          variant="outline"
          onClick={() => changePlan(build.character.id, { skill: measured.own })}
        >
          Show damage of {name}
        </Button>
      )}
      <Button variant="outline" onClick={() => openSupports(name)}>
        Supports for {name}
      </Button>
    </>
  )
}

interface SkillGroupsProps {
  tested?: string
  others: Parameters<typeof without>[0]
  instead?: string
  title: string
  restTitle: string
  onStop: () => void
  onTest: (skill: SkillOption) => void
}
function SkillGroups(props: SkillGroupsProps) {
  const { tested, others, instead, title, restTitle, onStop, onTest } = props
  const rank = useRank('plain')
  const [typed, setTyped] = useState('')
  const all = useAnswerInParts('others', { on: instead }, PARTS, { tests: others })
  const matches = search(typed)
  const fits = ({ name, tags, text }: SkillOption) =>
    !matches || matches([name, tags, text].join('\n'))
  const found = all.answers.flatMap(({ skills = [] }) => skills).filter(fits)
  const rest = all.answers.flatMap((answer) => answer.rest ?? []).filter(fits)
  const rowsOf = (skills: SkillOption[]) =>
    skills.map((skill) => (
      <SkillOptionRow
        key={skill.id}
        skill={skill}
        instead={instead}
        isTested={skill.name === tested}
        onPick={() => (skill.name === tested ? onStop() : onTest(skill))}
      />
    ))
  return (
    <>
      <OptionSearch label="Find a skill or what it does" value={typed} onChange={setTyped} />
      <OptionHeads />
      <OptionGroup title={title}>{rowsOf(found.toSorted(orderOf(rank)))}</OptionGroup>
      {all.isDone && (
        <FoldedGroup title={restTitle} what="skill" isOpen={!!typed}>
          {rowsOf(rest.toSorted((a, b) => a.name.localeCompare(b.name)))}
        </FoldedGroup>
      )}
      {typed && all.isDone && !found.length && !rest.length && <NothingFound typed={typed} />}
      <Measuring>
        {all.error ?? (!all.isDone && `Measuring every skill you could use: ${all.percent}%.`)}
      </Measuring>
    </>
  )
}
