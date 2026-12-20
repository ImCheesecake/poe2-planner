import { createJSONStorage, type StateStorage } from 'zustand/middleware'

/** Every tab keeps its own, and a new tab starts with the last one. */
const tabThenBrowser: StateStorage = {
  getItem: (name) => sessionStorage.getItem(name) ?? localStorage.getItem(name),
  setItem: (name, value) => {
    for (const store of [sessionStorage, localStorage]) store.setItem(name, value)
  },
  removeItem: (name) => {
    for (const store of [sessionStorage, localStorage]) store.removeItem(name)
  },
}
export const inTab = createJSONStorage(() => tabThenBrowser)
