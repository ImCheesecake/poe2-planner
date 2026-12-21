/** A PoB code is a whole build as text, packed and written in letters. */
export const looksLikeCode = (text: string) => /^[\w+/=-]{300,}$/.test(text.trim())

/** A character's own page on poe.ninja. Its address stays the same, only the code on it changes. */
export function ninjaPageOf(text: string) {
  const address = URL.canParse(text.trim()) ? new URL(text.trim()) : null
  const isCharacter =
    address?.origin === 'https://poe.ninja' && /^\/poe2\/.+\/character\/./.test(address.pathname)
  return isCharacter ? address.origin + address.pathname : null
}
/** A code holds no character name, only its page on poe.ninja does: it ends in the name. */
export const ninjaNameOf = (page: string) => decodeURIComponent(page.split('/').at(-1) ?? '')

/** What you write as a name: the name, or the link of the character's page on poe.ninja, which ends in it. */
export function readName(text: string): { name: string; link?: string } {
  const link = ninjaPageOf(text)
  return link ? { name: ninjaNameOf(link), link } : { name: text }
}

async function inflate(text: string) {
  const packed = Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (letter) =>
    letter.charCodeAt(0)
  )
  const stream = new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate'))
  return new Response(stream).text()
}

/** Turns a code back into the text PoB2 reads. */
export async function unpackCode(code: string) {
  const text = code.replace(/\s+/g, '')
  if (/^\w+:\/\//.test(text))
    throw new Error('That is a link. Open it, copy the code there and paste that.')
  const build = await inflate(text).catch(() => {
    throw new Error("That isn't a whole PoB code. Copy it again and paste all of it.")
  })
  if (build.includes('<PathOfBuilding>'))
    throw new Error('This code is for Path of Exile 1. This page only knows Path of Exile 2.')
  if (!build.includes('<PathOfBuilding2>')) throw new Error('There is no build in this code.')
  return build
}
