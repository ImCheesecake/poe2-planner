"""Fetches the pictures of skills, supports, unique items, item bases and runes from poe2db.tw. Start: python tools/pictures.py

Writes src/pictures/gems.webp, public/img/items/, and src/data/gem-pictures.json and src/data/item-pictures.json,
which say where each picture is. A picture that is already here isn't fetched again.
"""
import html
import json
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parent
sys.path.insert(0, str(HERE))
from pob import prepare

FOLDERS = {"gems": PROJECT / ".cache/gems", "items": PROJECT / "public/img/items"}
DATA = PROJECT / "src/data"
GEM_SHEET = PROJECT / "src/pictures/gems.webp"
GEM_PAGES = ("Support_Gems", "Skill_Gems", "Spirit_Gems", "Lineage_Supports")
# A page of bases also lists the uniques on them, but the page of all uniques is the complete one.
ITEM_PAGES = (
    "Amulets", "Rings", "Belts", "Body_Armours", "Helmets", "Gloves", "Boots", "Quivers", "Tower_Shields", "Crest_Shields", "Targes", "Bucklers", "Foci", "Daggers",
    "Claws", "Flails", "One_Hand_Axes", "One_Hand_Maces", "One_Hand_Swords", "Spears", "Sceptres", "Wands", "Bows", "Crossbows", "Staves",
    "Quarterstaves", "Two_Hand_Axes", "Two_Hand_Maces", "Two_Hand_Swords", "Talismans", "Traps", "Charms", "Life_Flasks", "Mana_Flasks", "Jewels", "Augment", "Unique_item",
)
SIZE, ACROSS = 48, 32
# One square of the inventory: in these pictures, and on the page.
SQUARE, SHOWN = 105, 47


def get(url):
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(request, timeout=40) as answer:
        return answer.read()


def page(name):
    return get(f"https://poe2db.tw/us/{name}").decode("utf-8", "replace")


def fetched(url, folder):
    """The file with this picture."""
    file = FOLDERS[folder] / (re.sub(r"\W+", "_", re.split(r"skillicons/|2ditems/", url.lower())[1].removesuffix(".webp")) + ".webp")
    if not file.exists():
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_bytes(get(url))
        time.sleep(0.05)
    return file


def gems():
    """Name of the gem to the address of its picture."""
    found = {}
    for name in GEM_PAGES:
        text = page(name)
        pairs = re.findall(r'src="(https://cdn\.poe2db\.tw/image/art/2dart/skillicons/[^"]+)"></a></div>\s*<figcaption[^>]*><a[^>]*>([^<]+)</a>', text, re.I)
        # Lineage supports have no icon of a skill, only the picture of the gem.
        for entry in entries(text):
            pairs += re.findall(r'src="(https://cdn\.poe2db\.tw/image/Art/2DItems/Gems/[^"]+)".*?<a class="gem_[^>]*>([^<]+)</a>', entry, re.S)[:1]
        for picture, gem in pairs:
            found.setdefault(html.unescape(gem).strip(), picture)
    return {**of_pob(), **found}


def of_pob():
    """The skills that no gem gives, like the ones of items. PoB2 knows which icon they have."""
    found = {}
    for name in ("act_str", "act_dex", "act_int", "other"):
        text = (prepare() / f"Data/Skills/{name}.lua").read_text(encoding="utf-8")
        for skill in text.split('\nskills["')[1:]:
            known, icon = re.search(r'\n\tname = "([^"]+)"', skill), re.search(r'\n\ticon = "(Art/2DArt/SkillIcons/[^"]+)\.dds"', skill)
            if known and icon:
                found.setdefault(known[1], f"https://cdn.poe2db.tw/image/{icon[1]}.webp")
    return found


def entries(text):
    return text.split('<div class="d-flex border-top rounded">')[1:]


def items():
    """Name of the unique item or the base to the address of its picture."""
    found = {}
    for name in ITEM_PAGES:
        try:
            text = page(name)
        except urllib.error.HTTPError as problem:
            print(f"no page {name}: {problem}")
            continue
        for entry in entries(text):
            picture = re.search(r'src="(https://cdn\.poe2db\.tw/image/Art/2DItems/[^"]+)"', entry)
            item = re.search(r'<span class="uniqueName">([^<]+)<|<a class="whiteitem[^>]*>([^<]+)</a>', entry)
            if picture and item:
                found.setdefault(html.unescape(item[1] or item[2]).strip(), picture[1])
    return found


def fetch_all(known, folder):
    """Address of a picture to its file, for every picture the site has."""
    files = {}
    for name, url in sorted(known.items()):
        try:
            files[url] = files.get(url) or fetched(url, folder)
        except urllib.error.HTTPError as problem:
            print(f"no picture of {name}: {problem}")
    return files


def write(name, value):
    (DATA / name).write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")


def gem_sheet():
    known = gems()
    files = fetch_all(known, "gems")
    pictures = sorted(files)
    sheet = Image.new("RGBA", (ACROSS * SIZE, (len(pictures) // ACROSS + 1) * SIZE))
    place = {}
    for index, url in enumerate(pictures):
        place[url] = (index % ACROSS, index // ACROSS)
        picture = Image.open(files[url]).convert("RGBA")
        sheet.paste(picture.resize((SIZE, SIZE), Image.LANCZOS), (place[url][0] * SIZE, place[url][1] * SIZE))
    sheet.save(GEM_SHEET, quality=82, method=6)
    write("gem-pictures.json", {"size": sheet.size, "cell": SIZE, "gems": {name: place[url] for name, url in sorted(known.items()) if url in place}})
    print(len(known), "gems,", len(pictures), "pictures")


def item_files():
    where, known = {}, items()
    files = fetch_all(known, "items")
    for name, url in sorted(known.items()):
        if url not in files:
            continue
        with Image.open(files[url]) as picture:
            where[name] = [files[url].stem, *(max(1, round(side / SQUARE)) * SHOWN for side in picture.size)]
    write("item-pictures.json", where)
    print(len(where), "items,", len({place[0] for place in where.values()}), "pictures")


if __name__ == "__main__":
    gem_sheet()
    item_files()
