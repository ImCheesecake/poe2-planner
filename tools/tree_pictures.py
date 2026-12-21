"""Makes the pictures of the passive tree out of PoB2's own textures. Start: python tools/tree_pictures.py

Writes src/pictures/tree-icons.webp and src/pictures/tree-frames.webp with the icons and frames the tree's nodes use,
src/data/tree-pictures.json with where each one is on them, and public/img/class/<name>.webp. Needs Node, which unpacks
PoB2's textures.
"""
import json
import re
import struct
import subprocess
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parent
sys.path.insert(0, str(HERE))
from pob import WANTED, checkout

SHEETS = {"icons": PROJECT / "src/pictures/tree-icons.webp", "frames": PROJECT / "src/pictures/tree-frames.webp"}
PLACES = PROJECT / "src/data/tree-pictures.json"
CLASSES = PROJECT / "public/img/class"
# Half of PoB2's textures, as big as PoB2's own sheets were before 0.27.0, and still sharp at the closest zoom.
SCALE = 0.5
CLASS_SIZE = 900
ACROSS = 2048
# The textures the tree's pictures are in. The others hold grey or older copies of the same pictures.
FROM = {"icons": re.compile(r"skills_\d"), "frames": re.compile(r"group-background_")}
CLASS_FILE = re.compile(r"ascendancy-background_1500_")
# The two kinds of compression PoB2's textures use, by their number in a DDS file, as Pillow's decoder names them.
FORMATS = {71: (1, "DXT1", 8), 98: (7, "BC7", 16)}
# Python has no zstd before 3.14. Node has.
UNPACK = "process.stdout.write(require('zlib').zstdDecompressSync(require('fs').readFileSync(process.argv[1])))"
DDS_HEADER, DX10_HEADER = 128, 20


def textures(tree):
    """PoB2's ddsCoords: for each texture, which layer holds each picture, counted from 1, and the part of it, if not all."""
    start = tree.index("ddsCoords={")
    found = {}
    for file, body in re.findall(r'\n\t\t\["([^"]+)"\]=\{(.*?)\n\t\t\}', tree[start : tree.index("\n\t},", start)], re.S):
        entries = re.findall(
            r'\n\t\t\t(?:\["([^"]+)"\]|(\w+))=(?:(\d+)|\{\s*\[1\]=(\d+),\s*\[2\]=(\d+),\s*\[3\]=(\d+),\s*\[4\]=(\d+),\s*\[5\]=(\d+)\s*\})',
            body,
        )
        found[file] = {
            quoted or bare: (int(layer), None) if layer else (int(cut_layer), tuple(map(int, (x, y, wide, high))))
            for quoted, bare, layer, x, y, wide, high, cut_layer in entries
        }
    return found


def layers(path):
    """Each layer of a texture, at its full size."""
    data = subprocess.run(["node", "-e", UNPACK, str(path)], capture_output=True, check=True).stdout
    height, width = struct.unpack_from("<II", data, 12)
    steps = struct.unpack_from("<I", data, 28)[0] or 1
    kind, _, _, count = struct.unpack_from("<IIII", data, DDS_HEADER)
    number, name, block = FORMATS[kind]
    sizes = [-(-max(1, width >> step) // 4) * -(-max(1, height >> step) // 4) * block for step in range(steps)]
    at = DDS_HEADER + DX10_HEADER
    found = []
    for _ in range(count):
        found.append(Image.frombytes("RGBA", (width, height), data[at : at + sizes[0]], "bcn", (number, name)))
        at += sum(sizes)
    return found


def pictures(folder, sheets, wanted):
    """The wanted pictures out of these textures, at half their size."""
    found = {}
    for file in sheets:
        entries = {name: place for name, place in sheets[file].items() if name in wanted and name not in found}
        if not entries:
            continue
        every = layers(folder / file)
        for name, (layer, part) in entries.items():
            picture = every[layer - 1]
            if part:
                x, y, wide, high = part
                picture = picture.crop((x, y, x + wide, y + high))
            size = (round(picture.width * SCALE), round(picture.height * SCALE))
            found[name] = picture.resize(size, Image.LANCZOS)
    return found


def sheet(found, out):
    """All pictures on one sheet, in rows from the tallest. Returns where each one is: x, y, width, height."""
    places, x, y, row = {}, 0, 0, 0
    for name, picture in sorted(found.items(), key=lambda item: (-item[1].height, item[0])):
        if x + picture.width > ACROSS:
            x, y, row = 0, y + row, 0
        places[name] = [x, y, picture.width, picture.height]
        x, row = x + picture.width, max(row, picture.height)
    whole = Image.new("RGBA", (ACROSS, y + row))
    for name, picture in found.items():
        whole.paste(picture, places[name][:2])
    whole.save(out, quality=85)
    return places


def classes(folder, sheets):
    """A picture of every class and ascendancy."""
    file = next(file for file in sheets if CLASS_FILE.match(file))
    every = layers(folder / file)
    CLASSES.mkdir(parents=True, exist_ok=True)
    for name, (layer, _) in sheets[file].items():
        every[layer - 1].resize((CLASS_SIZE, CLASS_SIZE), Image.LANCZOS).save(CLASSES / f"{name.removeprefix('Classes')}.webp", quality=80)
    return len(sheets[file])


def main():
    folder = checkout((*WANTED, "/src/TreeData/*/*.dds.zst")) / "src/TreeData/1_0"
    tree = (folder / "tree.lua").read_text(encoding="utf-8")
    sheets = textures(tree)
    nodes = tree[tree.index("\n\tnodes={") :]
    wanted = {
        "icons": set(re.findall(r'\n\t+icon="([^"]+)"', nodes)),
        "frames": set(re.findall(r'\n\t+(?:alloc|path|unalloc)="([^"]+)"', tree)),
    }
    places = {}
    for kind, out in SHEETS.items():
        files = [file for file in sheets if FROM[kind].match(file)]
        found = pictures(folder, {file: sheets[file] for file in files}, wanted[kind])
        places[kind] = sheet(found, out)
        print(kind, len(found), "of", len(wanted[kind]), "pictures,", round(out.stat().st_size / 1000), "kB")
    PLACES.write_text(json.dumps(places, sort_keys=True, separators=(",", ":")), encoding="utf-8")
    print(classes(folder, sheets), "class pictures")


if __name__ == "__main__":
    main()
