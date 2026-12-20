declare module '*/built/lua.mjs' {
  interface LuaOptions {
    wasmBinary?: ArrayBuffer | Uint8Array
    answer: (text: string) => void
    failed: (text: string) => void
    preRun: ((lua: Lua) => void)[]
  }
  export interface Lua {
    ENV: Record<string, string>
    HEAPU8: Uint8Array
    FS: {
      mkdirTree: (path: string) => void
      chdir: (path: string) => void
      writeFile: (path: string, data: string | Uint8Array, options?: { canOwn: boolean }) => void
    }
    ccall: (name: string, returns: 'number', types: 'string'[], values: string[]) => number
  }
  const makeLua: (options: LuaOptions) => Promise<Lua>
  export default makeLua
}
