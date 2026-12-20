"""Builds Lua 5.2 for the browser: python tools/build_lua.py. Needs emcc 7.0.3 from https://emscripten.org, in .cache/emsdk
(see README.md), in EMCC or on the path."""
import hashlib
import io
import os
import shutil
import subprocess
import sys
import tarfile
from pathlib import Path

PROJECT = Path(__file__).resolve().parent.parent
CACHE = PROJECT / ".cache"
OUT = PROJECT / "src/engine/built"
HOST = PROJECT / "engine/host"
EMSDK_EMCC = CACHE / "emsdk/upstream/emscripten/emcc.py"

# PoB2 is written for LuaJIT: Lua 5.1 with goto. 5.1 has no goto, and 5.3 and later write whole numbers in another way.
LUA = "lua-5.2.4"
LUA_SUM = "b9e2e4aad6789b3b63a056d442f7b39f0ecfca3ae0f1fc0ae4e9614401b69f4b"

# PoB2 uses the syntax LuaJIT got in July 2026: a += 1, a?.b, continue and |a| -> b. The patch teaches it to Lua 5.2, and takes
# away where 5.2 is stricter: "%+" in the new text of gsub, %d with a number that is too big, and _ENV as a name.
PATCH = HOST / "luajit.patch"

OPTIONS = [
    "-O3", "-flto", "-DLUA_COMPAT_ALL", "-DLUA_USE_STRTODHEX", "-DLUA_USE_LONGLONG",
    "-Dluai_makeseed()=0",  # The same order in every table on every visit, so answers can be compared.
    "-sSUPPORT_LONGJMP=wasm", "-sALLOW_MEMORY_GROWTH", "-sMAXIMUM_MEMORY=2GB", "-sSTACK_SIZE=4MB",
    "-sMODULARIZE", "-sEXPORT_ES6", "-sENVIRONMENT=worker,node", "-sFORCE_FILESYSTEM",
    "-sEXPORTED_RUNTIME_METHODS=ccall,FS,ENV,HEAPU8", "-sINCOMING_MODULE_JS_API=preRun,wasmBinary",
]  # fmt: skip


def lua_source():
    folder = CACHE / LUA
    shutil.rmtree(folder, ignore_errors=True)
    packed = subprocess.run(["curl", "-sSf", f"https://www.lua.org/ftp/{LUA}.tar.gz"], capture_output=True, check=True).stdout
    if hashlib.sha256(packed).hexdigest() != LUA_SUM:
        sys.exit(f"{LUA} isn't the file lua.org describes.")
    with tarfile.open(fileobj=io.BytesIO(packed)) as archive:
        archive.extractall(CACHE, filter="data")
    place = folder.relative_to(PROJECT).as_posix()
    subprocess.run(["git", "-c", "core.autocrlf=false", "apply", f"--directory={place}", str(PATCH)], cwd=PROJECT, check=True)
    return folder / "src"


def compiler():
    if os.environ.get("EMCC"):
        return [os.environ["EMCC"]]
    if EMSDK_EMCC.exists():
        return [sys.executable, str(EMSDK_EMCC)]
    return [shutil.which("emcc") or sys.exit("emcc isn't installed, or not on the path.")]


def main():
    emcc = compiler()
    source = lua_source()
    OUT.mkdir(parents=True, exist_ok=True)
    files = [str(file) for file in source.glob("*.c") if file.name not in ("lua.c", "luac.c")]
    subprocess.run([*emcc, *OPTIONS, f"-I{source}", str(HOST / "host.c"), *files, "-o", str(OUT / "lua.mjs")], check=True)
    for file in sorted(OUT.iterdir()):
        print(file.name, f"{file.stat().st_size / 1000:.0f} kB")


if __name__ == "__main__":
    main()
