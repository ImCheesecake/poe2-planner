import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { expect, it } from 'vitest'

const SOURCE = import.meta.dirname
const filesIn = (folder: string): string[] =>
  readdirSync(folder, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? filesIn(join(folder, entry.name))
      : /\.(tsx?|css)$/.test(entry.name)
        ? [join(folder, entry.name)]
        : []
  )

/** A coloured stripe along one side of a row: a wide or coloured border on one side, or an inset shadow. */
const STRIPE =
  /\bborder-[lrse]-(?:[2-9]|\d{2,}|\[|(?!0\b)[a-z])|inset_-?[1-9]\d*px_0|border-(?:left|right|inline-start|inline-end)(?:-width|-color)?:/

it('has no coloured stripe on one side of anything', () => {
  const stripes = filesIn(SOURCE).flatMap((file) =>
    readFileSync(file, 'utf-8')
      .split('\n')
      .filter((line) => STRIPE.test(line))
      .map((line) => `${relative(SOURCE, file)}: ${line.trim()}`)
  )
  expect(stripes).toEqual([])
})
