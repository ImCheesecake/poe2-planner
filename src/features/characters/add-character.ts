import { create } from 'zustand'
import { parseId } from '@/domain/numbers'
import { looksLikeCode, ninjaNameOf, ninjaPageOf, readName } from '@/domain/pob-code'
import { closeEngine } from '@/engine/engines'
import { pobQuery, queryClient } from '@/engine/queries'
import type { Me } from '@/engine/types'
import {
  removeCharacter,
  saveCharacter,
  useCharacters,
  type Character,
  type Pasted,
} from '@/stores/characters'
import { openCharacter, usePage } from '@/stores/page'
import { changePlan, planOf, removePlan } from '@/stores/plans'

interface Adding {
  isOpen: boolean
  /** The character that gets a new code, or nothing for a new one. */
  updates?: Pasted
  code: string
  link: string
  /** The name you gave a new character. */
  name: string
  problem: string
  isBusy: boolean
}
const CLOSED: Adding = {
  isOpen: false,
  updates: undefined,
  code: '',
  link: '',
  name: '',
  problem: '',
  isBusy: false,
}
/** The screen to add a character or to give one a new code. */
export const useAdding = create<Adding>(() => CLOSED)

export const startAdding = () => useAdding.setState({ ...CLOSED, isOpen: true })
export const stopAdding = () => useAdding.setState(CLOSED)
/** Its page on poe.ninja opens at once, because that is where the new code is. */
export function startUpdating(character: Pasted) {
  useAdding.setState({ ...CLOSED, isOpen: true, updates: character, link: character.link ?? '' })
  if (character.link) window.open(character.link, '_blank', 'noreferrer')
}
export const typeCode = (code: string) => useAdding.setState({ code, problem: '' })
export const typeName = (text: string) => useAdding.setState(readName(text))

/** A name you give it, or what you gave it before. Without one, a code says only its ascendancy. */
const aboutOf = (me: Me, name: string) => ({
  name: name.trim() || me.ascendancy || me.class,
  class: me.class,
  ascendancy: me.ascendancy,
  level: me.level,
  main: me.main,
})
function problemWith(me: Me, old?: Character) {
  if (!me.skills.length) return 'This build has no skills, so there is nothing to measure.'
  if (old && me.class !== old.class)
    return `This code is a ${me.class}, and ${old.name} is a ${old.class}. Use "Add a character" for it.`
  return ''
}

const SAME_CODE =
  'This is the code you already have. Import the character again in PoB2 and click Generate, or wait until poe.ninja shows the change.'

function keepLink(link: string) {
  const { updates } = useAdding.getState()
  const name = ninjaNameOf(link)
  const renamed = updates && { ...updates, link, name }
  if (renamed) saveCharacter(renamed)
  useAdding.setState({ isOpen: true, link, name, updates: renamed, code: '', problem: '' })
}

/** A name, or the link of the character's page on poe.ninja, which names it and opens with Update. */
export function renameCharacter(character: Pasted, text: string) {
  const { name, link } = readName(text.trim())
  if (name) saveCharacter({ ...character, name, link: link ?? character.link })
}

/** A code becomes a character once PoB2 could open it. The one you are updating makes place for it. */
export async function submitCode(typed: string) {
  const { updates, isBusy, link: known, name } = useAdding.getState()
  const code = typed.trim()
  if (isBusy || !code) return
  const link = ninjaPageOf(code)
  if (link) return keepLink(link)
  const same = useCharacters.getState().added.find((character) => character.code === code)
  if (same && same.id === updates?.id) return useAdding.setState({ code, problem: SAME_CODE })
  if (same) return show(same.id)

  useAdding.setState({ isOpen: true, code, problem: '', isBusy: true })
  const time = Date.now()
  const fresh = { id: updates?.id ?? `code ${time}`, version: String(time), code }
  const engineId = `${fresh.id} ${fresh.version}`
  try {
    const me = await queryClient.fetchQuery(pobQuery(fresh, { op: 'me' }))
    const problem = problemWith(me, updates)
    if (problem) throw new Error(problem)
    if (updates) closeEngine(`${updates.id} ${updates.version}`)
    forgetMissingSkills(fresh.id, me)
    saveCharacter({
      ...fresh,
      ...aboutOf(me, updates?.name ?? name),
      time,
      link: known || undefined,
    })
    show(fresh.id)
  } catch (problem) {
    closeEngine(engineId)
    useAdding.setState({ isBusy: false, problem: (problem as Error).message })
  }
}
/** Your tests stay. Only the numbers of a skill the character no longer has go. */
function forgetMissingSkills(id: string, me: Me) {
  const { numbers, extra, hidden = [] } = planOf(id)
  const isThere = (pick: string) => {
    const { skill } = parseId(pick)
    return !skill || me.skills.some(({ name }) => name === skill.skill)
  }
  const left = numbers?.filter(isThere)
  if (left?.length !== numbers?.length || ![...extra, ...hidden].every(isThere))
    changePlan(id, {
      numbers: left?.length ? left : undefined,
      extra: extra.filter(isThere),
      hidden: hidden.filter(isThere),
    })
}
function show(id: string) {
  stopAdding()
  openCharacter(id)
}

export function dropCharacter({ id, version }: Character) {
  closeEngine(`${id} ${version}`)
  removeCharacter(id)
  removePlan(id)
  if (usePage.getState().open === id) openCharacter('')
}

/** A code you paste anywhere on the page. In the box for codes anything counts as one. Says whether it was one. */
export function pasteCode(text: string, isCodeBox = false) {
  if (!isCodeBox && !looksLikeCode(text)) return false
  if (!useAdding.getState().isOpen) startAdding()
  void submitCode(text)
  return true
}
