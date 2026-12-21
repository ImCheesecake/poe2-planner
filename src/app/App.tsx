import { useEffect } from 'react'
import { BuildProvider } from '@/build/BuildProvider'
import { AddCharacter } from '@/features/characters/AddCharacter'
import { useAdding } from '@/features/characters/add-character'
import { Header } from '@/features/characters/Header'
import { useAllCharacters } from '@/features/characters/useAllCharacters'
import { InfoCard } from '@/features/card/InfoCard'
import { TreeProvider } from '@/features/tree/TreeProvider'
import { usePage } from '@/stores/page'
import { Footer } from './Footer'
import { usePasteCodes } from './usePasteAnywhere'
import { Work } from './Work'

export function App() {
  const { characters, isPending } = useAllCharacters()
  const openId = usePage((page) => page.open)
  const isAdding = useAdding((adding) => adding.isOpen)
  const open = characters.find(({ id }) => id === openId) ?? characters[0]
  const showsAdding = isAdding || (!isPending && !open)
  usePasteCodes()
  useEffect(() => {
    if (open && open.id !== openId) usePage.setState({ open: open.id })
  }, [open, openId])
  const page = (
    <>
      <Header characters={characters} open={open} isComplete={!showsAdding && !!open} />
      {showsAdding && <AddCharacter canClose={!!open} />}
      {open && !showsAdding && <Work />}
      <Footer />
      <InfoCard />
    </>
  )
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[1660px] flex-col lg:h-[max(100vh,860px)]">
      {open ? (
        <BuildProvider key={open.id} character={open}>
          <TreeProvider>{page}</TreeProvider>
        </BuildProvider>
      ) : (
        page
      )}
    </div>
  )
}
