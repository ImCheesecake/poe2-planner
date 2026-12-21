"""Packs PoB2 and our engine into one file for the browser: python tools/pack.py. Every Lua file, without the pictures."""
import gzip
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parent
sys.path.insert(0, str(HERE))
from pob import prepare

# Not .gz: some servers have the browser unpack a file with that name.
PACKED = PROJECT / "src/engine/built/pob.bin"
FOLDERS = ("Classes", "Modules", "Data", "lua")
FILES = ("HeadlessWrapper.lua", "_SimpleGraphic.def.lua", "Launch.lua", "GameVersions.lua", "UpdateCheck.lua", "manifest.xml", "LICENSE.md")


def files(pob):
    """Where each file goes in the browser, and where it is here."""
    for name in FILES:
        yield f"/pob/{name}", pob / name
    for folder in FOLDERS:
        for file in (pob / folder).rglob("*.lua"):
            yield f"/pob/{file.relative_to(pob).as_posix()}", file
    for file in (pob / "TreeData").glob("*/*.lua"):
        yield f"/pob/{file.relative_to(pob).as_posix()}", file
    for place, folder in (("/engine", PROJECT / "engine"), ("/host", PROJECT / "engine/host")):
        for file in folder.glob("*.lua"):
            yield f"{place}/{file.name}", file


def unmarked(text):
    """PoB2 starts its launch files with "#@" for its own launcher. LuaJIT reads a first line that starts with "#" and not
    "#!" as a line number since 2026-10-20 (its commit c41d727). The line stays, empty, so the numbers of the others do too."""
    return re.sub(rb"\A#(?!!)[^\n]*", b"", text)


def pack():
    """One line that says which files there are and how long each is, then all of them in a row."""
    index, parts = [], []
    for place, file in sorted(files(prepare())):
        parts.append(unmarked(file.read_bytes().replace(b"\r\n", b"\n")))
        index.append([place, len(parts[-1])])
    return json.dumps(index).encode() + b"\n" + b"".join(parts)


def is_old():
    """Whether PoB2 or one of our files changed after it was packed."""
    return not PACKED.exists() or any(file.stat().st_mtime > PACKED.stat().st_mtime for _, file in files(prepare()))


def main():
    PACKED.parent.mkdir(parents=True, exist_ok=True)
    packed = pack()
    small = gzip.compress(packed, 9, mtime=0)
    PACKED.write_bytes(small)
    print(f"{len(packed) / 1e6:.1f} MB, {len(small) / 1e6:.1f} MB packed")


if __name__ == "__main__":
    main()
