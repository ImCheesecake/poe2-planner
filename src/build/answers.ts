import { useQueries, useQuery, type UseQueryResult } from '@tanstack/react-query'
import { CHARMS_IN_USE, isCharm } from '@/domain/game'
import type { Test } from '@/domain/tests'
import { followed, isSamePart, parseId, type Values } from '@/domain/numbers'
import { pobQuery } from '@/engine/queries'
import type { Question } from '@/engine/pob'
import type { Answer, Details, Operation } from '@/engine/types'
import { useBuild, type Build } from './build'
import { changesOf, partsAbout, setupAbout } from './questions'

interface Options {
  /** What to measure with, when that isn't everything you test. */
  tests?: Test[]
  /** The skill a list is about, measured instead of the main one. */
  about?: string
  /** A number of that skill whose part PoB2 measures first, as the main one. */
  lead?: string
  enabled?: boolean
}

/** Every number's value now: the table's, or else the one its part of a skill has. */
export const valuesNow = ({ skills = [], numbers }: Build): Values =>
  Object.assign({}, ...skills.map((part) => part.now), numbers?.after)

/** The parts of a skill that a list about it measures, the one of the lead number first while that is shown. */
export function partsOfList({ picked, extra, skills }: Build, skill: string, lead?: string) {
  const shown = [...picked, ...extra]
  const parts = partsAbout(shown, skill, skills)
  const first = lead && shown.includes(lead) && parseId(lead).skill
  return first && parts.some((part) => isSamePart(part, first))
    ? [first, ...parts.filter((part) => !isSamePart(part, first))]
    : parts
}

const questionOf = <O extends Operation>(
  build: Build,
  op: O,
  details: Details<O> & { part?: number; parts?: number },
  { tests = build.tests, about, lead }: Options
) =>
  ({
    op,
    ...details,
    ...(about
      ? setupAbout(build.listSetup, about, partsOfList(build, about, lead))
      : build.listSetup),
    changes: changesOf(tests),
  }) as unknown as Question & { op: O }

/** Asks PoB2 something about the open build. Every question waits for the numbers of the whole. */
export function useAnswer<O extends Operation>(op: O, details: Details<O>, options: Options = {}) {
  const build = useBuild()
  return useQuery({
    ...pobQuery(build.character, questionOf(build, op, details, options)),
    enabled: build.isCurrent && options.enabled !== false,
  })
}

function combine<T>(results: UseQueryResult<T>[]) {
  const answers = results.flatMap(({ data }) => (data ? [data] : []))
  return {
    answers,
    isDone: answers.length === results.length,
    percent: Math.round((answers.length / results.length) * 100),
    error: results.find(({ error }) => error)?.error?.message,
  }
}
/** The same question in parts, so a click in between doesn't wait for all of it. */
export function useAnswerInParts<O extends Operation>(
  op: O,
  details: Details<O>,
  parts: number,
  options: Options = {}
) {
  const build = useBuild()
  return useQueries({
    queries: Array.from({ length: parts }, (_, part) => ({
      ...pobQuery(build.character, questionOf(build, op, { ...details, part, parts }, options)),
      enabled: build.isCurrent && options.enabled !== false,
    })),
    combine: combine<Answer<O>>,
  })
}

/** The same question about several things. */
export function useAnswers<O extends Operation>(
  op: O,
  details: Details<O>[],
  options: Options = {}
) {
  const build = useBuild()
  return useQueries({
    queries: details.map((each) => ({
      ...pobQuery(build.character, questionOf(build, op, each, options)),
      enabled: build.isCurrent && options.enabled !== false,
    })),
    combine: dataOf<Answer<O>>,
  })
}
const dataOf = <T>(results: UseQueryResult<T>[]) => results.map(({ data }) => data)

/** The numbers with these tests. About a skill, also those of every part of it a list about it measures. */
export function useNumbersWith(tests: Test[], about?: string) {
  const { tests: all, numbers, setup, listSetup, main } = useBuild()
  const isSame = !about && setup.when === listSetup.when
  const isAll = isSame && JSON.stringify(changesOf(tests)) === JSON.stringify(changesOf(all))
  const { data } = useAnswer('try', {}, { tests, about, enabled: !isAll })
  if (isAll || !data) return isAll ? numbers : data
  return { ...data, after: followed(data.after, setup.skill, main) }
}

interface LooseItem {
  slot?: string
  text?: string
  off?: number[]
  add?: string[]
}
const isCharmText = (text = '') => /^Item Class: Charms|^Rarity: .*\n.*Charm/m.test(text)
export function looseItemQuery({ character, setup }: Build, item: LooseItem) {
  const { when: _, ...rest } = setup
  const charms = isCharm(item.slot ?? '') || isCharmText(item.text)
  return pobQuery(character, {
    op: 'item',
    ...item,
    ...rest,
    ...(charms && { when: CHARMS_IN_USE }),
    changes: [],
  })
}
/** An item by itself, against what you wear now. */
export function useLooseItem(item: LooseItem, enabled = true) {
  const build = useBuild()
  return useQuery({ ...looseItemQuery(build, item), enabled: enabled && build.isCurrent })
}
export function useLooseItems(items: LooseItem[]) {
  const build = useBuild()
  return useQueries({
    queries: items.map((item) => ({ ...looseItemQuery(build, item), enabled: build.isCurrent })),
    combine: dataOf<Answer<'item'>>,
  })
}
