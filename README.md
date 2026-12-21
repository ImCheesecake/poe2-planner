# Path of Exile 2 build planner

Test skills, support gems, items and passive nodes on a character, and see what each one does to your numbers.
Path of Building 2 runs in your browser and does the counting, so the numbers are the ones PoB2 shows.

Open it at https://imcheesecake.github.io/poe2-planner/

## How to use it

1. Get a PoB code for your character. In Path of Building 2: Import/Export Build, Generate, Copy. Without PoB2:
   find the character on poe.ninja and copy the import code for Path of Building there.
2. Paste the code on the page. The character opens in about ten seconds, longer on a phone.
3. Pick a skill, a support or an item you have. The list shows what could go there and what it changes, first what
   you have now. Pick a row to test it. Tests add up in the table at the top.
4. Choose numbers picks what the table shows and the lists sort by, from PoB2's sidebar and Calcs tab. The page
   starts with the main skill's damage, the effective hit pool, life, energy shield, mana and resistances: a start,
   not a ranking.

Paste an item from the game (Ctrl+C on it in the game) anywhere on the page to test it in its slot.
Codes and tests stay in your browser. Nothing is sent anywhere. Remove, next to Update, takes a character out again.

## What the numbers leave out

- Cooldowns and area are not part of damage per hit.
- PoB2 counts one part of a skill at a time, like the projectile or the explosion. Each part is a number of its own,
  and a skill's supports are measured on every part of it that does damage.
- Flasks and charms aren't counted in the table.
- Two changes to PoB2 0.26.0 (`tools/pob.py`): trap damage counts for trap explosions, and survival counts every hit
  instead of skipping some.

## Run it yourself

Needs Node 26, Python 3.11 or newer and git.

    npm ci
    npm run engine        builds Lua for the browser and packs PoB2 with the engine
    npm run dev           then open http://127.0.0.1:8941/

`npm run engine` needs emcc 7.0.3 from https://emscripten.org. It takes the one in `EMCC`, else the one in
`.cache/emsdk`, else the one on the path. To put it in `.cache/emsdk`:

    git clone --depth 1 --branch 7.0.3 https://github.com/emscripten-core/emsdk.git .cache/emsdk
    python .cache/emsdk/emsdk.py install 7.0.3
    python .cache/emsdk/emsdk.py activate 7.0.3

The PoB2 version is in `pob.json`. `tools/pob.py` fetches it from PoB2's repository.

`npm run check` runs the type check, the linter, the search for copied code, the format check and the tests.

## How it works

- `engine/` is Lua that runs inside PoB2: it opens the character and answers questions like "what if this support
  went in that socket". `engine/host/` makes PoB2's LuaJIT code run on plain Lua 5.2 in WebAssembly.
- `src/engine/` runs that in a web worker and asks it questions one at a time.
- `src/features/` is the page, in React with TanStack Query, Zustand and shadcn/ui.
- `public/characters.json` lists characters that come with the page, next to the ones a visitor pastes. It is empty
  here. A server of your own can fill it with characters imported in PoB2: `Own` in `src/stores/characters.ts` says what
  each one needs.

## Licence

MIT, see `LICENSE`. The page ships Path of Building Community (MIT), Lua (MIT) and the Alegreya fonts (SIL Open Font
License); their licences are in `public/licenses.txt`. The pictures of skills, items and classes are from Path of
Exile 2. This product isn't affiliated with or endorsed by Grinding Gear Games in any way.
