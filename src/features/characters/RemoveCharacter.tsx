import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import type { Character } from '@/stores/characters'
import { dropCharacter } from './add-character'

/** Takes a pasted character out of this browser, once you say so. */
export function RemoveCharacter({ character }: { character: Character }) {
  const { name } = character
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="outline" />}>Remove</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove {name} from this browser?</AlertDialogTitle>
          <AlertDialogDescription>
            Your tests and the numbers you picked for this character go too. Paste the code again to
            get the character back.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep</AlertDialogCancel>
          <AlertDialogAction onClick={() => dropCharacter(character)}>
            Remove {name}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
