import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import type { Pasted } from '@/stores/characters'
import { renameCharacter } from './add-character'

/** A code holds no name, so a pasted character gets the one you give it. */
export function RenameCharacter({ character }: { character: Pasted }) {
  const [typed, setTyped] = useState('')
  const [isOpen, setOpen] = useState(false)
  const openOrClose = (next: boolean) => {
    setOpen(next)
    if (next) setTyped(character.name)
  }
  return (
    <Popover open={isOpen} onOpenChange={openOrClose}>
      <PopoverTrigger render={<Button variant="outline" />}>Rename</PopoverTrigger>
      <PopoverContent align="end" className="w-80">
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            renameCharacter(character, typed)
            setOpen(false)
          }}
        >
          <Field>
            <FieldLabel htmlFor="rename">Name</FieldLabel>
            <Input
              id="rename"
              autoFocus
              placeholder="As in the game, or its poe.ninja link"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              onFocus={(event) => event.target.select()}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <PopoverClose render={<Button type="button" variant="outline" />}>
              Keep {character.name}
            </PopoverClose>
            <Button type="submit" disabled={!typed.trim()}>
              Save
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  )
}
