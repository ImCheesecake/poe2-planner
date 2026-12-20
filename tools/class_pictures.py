"""Cuts a picture of every class and ascendancy out of PoB2's own sheets. Start: python tools/class_pictures.py

Writes public/img/class/<name>.webp.
"""
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from pob import WANTED, checkout

OUT = HERE.parent / "public/img/class"
SIZE = 900


def cut(sheet, cells, names):
    """cells says where each picture is on this sheet: height, width, x, y."""
    with Image.open(sheet) as picture:
        for cell, place in re.findall(r'\["(class\w+:Class\d+)"\]=\{(.*?)\}', cells, re.S):
            high, wide, x, y = map(int, re.findall(r"=(\d+)", place))
            if cell in names:
                part = picture.crop((x, y, x + wide, y + high)).resize((SIZE, SIZE), Image.LANCZOS)
                part.save(OUT / f"{names[cell]}.webp", quality=80)


def main():
    folder = checkout((*WANTED, "/src/TreeData/*/background-*.webp")) / "src/TreeData/1_0"
    text = (folder / "tree.lua").read_text(encoding="utf-8")
    names = dict(re.findall(r'image="(class\w+:Class\d+)".*?\bname="([^"]+)"', text, re.S))
    sheets = re.findall(r'\["(background-\w+\.webp)"\]=\{(.*?)\n\t\t\}', text, re.S)
    OUT.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(lambda sheet: cut(folder / sheet[0], sheet[1], names), sheets))
    print(len(names), "pictures")


if __name__ == "__main__":
    main()
