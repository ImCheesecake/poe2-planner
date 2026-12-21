import { XIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { PanelHeader, Status } from '@/components/Panel'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { useCharacters } from '@/stores/characters'
import { CharacterName } from './CharacterName'
import {
  dropCharacter,
  stopAdding,
  submitCode,
  typeCode,
  typeName,
  useAdding,
} from './add-character'

const BUILDS = 'https://poe.ninja/poe2/builds'
const Away = ({ to, children }: { to: string; children: ReactNode }) => (
  <a href={to} target="_blank" rel="noreferrer" className="underline underline-offset-4">
    {children}
  </a>
)
const Note = ({ children }: { children: ReactNode }) => (
  <p className="text-sm text-muted-foreground">{children}</p>
)

/** Where a code comes from, for a new character or for one that gets a new code. */
export function AddCharacter({ canClose }: { canClose: boolean }) {
  const updates = useAdding((adding) => adding.updates)
  return (
    <section
      aria-label="Add a character"
      className="mx-auto my-6 flex w-[min(54rem,100%-1.25rem)] flex-col gap-3.5 panel px-6! py-4.5! max-md:px-3.5!"
    >
      <PanelHeader title={updates ? `Update ${updates.name}` : 'Add a character'}>
        {canClose && (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close"
            className="ml-auto"
            onClick={stopAdding}
          >
            <XIcon />
          </Button>
        )}
      </PanelHeader>
      <p>
        {updates
          ? 'Paste a new code. It takes the place of the old one, and your tests stay.'
          : 'Paste a PoB code, and test skills, supports, items and nodes on that character.'}
      </p>
      {!updates && <NameField />}
      <CodeForm button={updates ? 'Update' : 'Open'} />
      <div className="grid gap-x-7 gap-y-4 md:grid-cols-2">
        <FromPob
          first={
            updates ? 'Import the character again, with both import buttons.' : 'Open the build.'
          }
        />
        <FromNinja isNew={!updates} />
      </div>
      {!updates && <Added />}
      <Note>
        PoB2 runs in this browser, so your code isn't sent anywhere. It stays here until you remove
        it.
      </Note>
    </section>
  )
}

/** Before the code, because a pasted code opens at once. */
function NameField() {
  const name = useAdding((adding) => adding.name)
  return (
    <Field orientation="horizontal" className="flex-wrap gap-x-3">
      <FieldLabel htmlFor="name" className="flex-none!">
        Name
      </FieldLabel>
      <Input
        id="name"
        placeholder="As in the game"
        value={name}
        onChange={(event) => typeName(event.target.value)}
        className="w-72"
      />
      <FieldDescription className="w-auto flex-1 basis-60">
        A code holds no name. Left empty, the character is called after its ascendancy.
      </FieldDescription>
    </Field>
  )
}

function CodeForm({ button }: { button: string }) {
  const { code, problem, isBusy } = useAdding()
  return (
    <>
      <form
        className="flex items-start gap-2 max-md:flex-col max-md:items-stretch"
        onSubmit={(event) => {
          event.preventDefault()
          void submitCode(code)
        }}
      >
        <Textarea
          data-code
          aria-label="PoB code"
          placeholder="Paste the code here"
          spellCheck={false}
          autoComplete="off"
          autoFocus
          value={code}
          onChange={(event) => typeCode(event.target.value)}
          className="field-sizing-fixed h-21 resize-none break-all"
        />
        <Button type="submit" variant="outline" size="lg" disabled={isBusy}>
          {isBusy && <Spinner data-icon="inline-start" />}
          {button}
        </Button>
      </form>
      <Status className="text-worse">{problem}</Status>
      <Status>
        {isBusy &&
          'Opening this character in PoB2. That takes about ten seconds, longer on a phone.'}
      </Status>
    </>
  )
}

const Steps = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="flex flex-col gap-1.5">
    <h3 className="text-lg">{title}</h3>
    <ol className="list-decimal pl-5 *:py-0.5">{children}</ol>
  </div>
)
const FromPob = ({ first }: { first: string }) => (
  <Steps title="From PoB2">
    <li>{first}</li>
    <li>Go to Import/Export Build, click Generate, then Copy.</li>
  </Steps>
)
function FromNinja({ isNew }: { isNew: boolean }) {
  const link = useAdding((adding) => adding.link)
  return (
    <div className="flex flex-col gap-1.5">
      <Steps title="From poe.ninja, without PoB2">
        <li>
          <Away to={link || BUILDS}>
            {link ? "Open the character's page" : 'Find the character on poe.ninja'}
          </Away>
          .
        </li>
        <li>Copy the import code for Path of Building there.</li>
      </Steps>
      <Note>
        {link
          ? 'Update opens this page from now on.'
          : isNew
            ? 'Paste the link of its page in Name: the name comes from it, and Update opens that page next time.'
            : 'Paste the link of its page in the box above too, and Update opens it next time.'}
      </Note>
      {isNew && (
        <Note>
          Not in their list? Connect your Path of Exile account on{' '}
          <Away to="https://poe.ninja/account">poe.ninja/account</Away> first.
        </Note>
      )}
    </div>
  )
}

function Added() {
  const added = useCharacters((state) => state.added)
  if (!added.length) return null
  return (
    <div>
      <h3 className="mb-1 text-lg">Added in this browser</h3>
      <ul className="divide-y">
        {added.map((character) => (
          <li key={character.id} className="flex items-center justify-between gap-3 py-1.5">
            <CharacterName character={character} />
            <Button
              variant="outline"
              aria-label={`Remove ${character.name}`}
              onClick={() => dropCharacter(character)}
            >
              Remove
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}
