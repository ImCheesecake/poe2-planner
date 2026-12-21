import { describe, expect, it } from 'vitest'
import { looksLikeCode, ninjaNameOf, ninjaPageOf, readName, unpackCode } from './pob-code'

async function codeOf(text: string) {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('deflate'))
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer())
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
}

describe('readName', () => {
  it('takes a name as you type it', () => {
    expect(readName('Lippe')).toEqual({ name: 'Lippe' })
  })
  it("takes the name from the link of a character's page on poe.ninja, and the link", () => {
    const link =
      'https://poe.ninja/poe2/builds/rise-of-the-abyssal/character/someone-1234/Lippe_CoW?i=0'
    expect(readName(link)).toEqual({
      name: 'Lippe_CoW',
      link: 'https://poe.ninja/poe2/builds/rise-of-the-abyssal/character/someone-1234/Lippe_CoW',
    })
  })
})

describe('unpackCode', () => {
  it('reads a PoB2 code, also with line breaks in it', async () => {
    const code = await codeOf('<PathOfBuilding2><Build level="55"/></PathOfBuilding2>')
    const broken = `${code.slice(0, 10)}\n${code.slice(10)}`
    expect(await unpackCode(broken)).toContain('level="55"')
  })
  it('says when a code is for Path of Exile 1', async () => {
    const code = await codeOf('<PathOfBuilding><Build/></PathOfBuilding>')
    await expect(unpackCode(code)).rejects.toThrow('Path of Exile 1')
  })
  it('says when the code was cut off', async () => {
    const code = await codeOf('<PathOfBuilding2><Build/></PathOfBuilding2>')
    await expect(unpackCode(code.slice(0, 12))).rejects.toThrow("isn't a whole PoB code")
  })
  it('says when it is a link', async () => {
    await expect(unpackCode('https://pobb.in/abc')).rejects.toThrow('That is a link')
  })
})

describe('looksLikeCode', () => {
  it('takes long runs of code letters only', () => {
    expect(looksLikeCode('eN' + 'x'.repeat(400))).toBe(true)
    expect(looksLikeCode('Item Class: Helmets\nRarity: Rare')).toBe(false)
  })
})

describe('ninjaPageOf', () => {
  it('keeps the address of a character page without the rest', () => {
    expect(ninjaPageOf('https://poe.ninja/poe2/builds/vaal/character/Account-1234/Name?i=1')).toBe(
      'https://poe.ninja/poe2/builds/vaal/character/Account-1234/Name'
    )
    expect(ninjaPageOf('https://poe.ninja/poe2/builds')).toBeNull()
  })
})

describe('ninjaNameOf', () => {
  it('is the last part of the page', () => {
    expect(ninjaNameOf('https://poe.ninja/poe2/builds/vaal/character/Account-1234/Name')).toBe(
      'Name'
    )
    expect(ninjaNameOf('https://poe.ninja/poe2/builds/vaal/character/Account-1234/%C3%85sa')).toBe(
      'Åsa'
    )
  })
})
