"""Gets the Lua files of Path of Building 2 from its repository and patches what it doesn't count."""
import json
import shutil
import subprocess
from pathlib import Path

PROJECT = Path(__file__).resolve().parent.parent
CACHE = PROJECT / ".cache"
VERSION = json.loads((PROJECT / "pob.json").read_text(encoding="utf-8"))["version"]

REPO = "https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2.git"
WANTED = (
    "/src/*.lua", "/src/Classes/", "/src/Modules/", "/src/Data/", "/src/TreeData/*/*.lua",
    "/runtime/lua/", "/manifest.xml", "/LICENSE.md",
)  # fmt: skip

# Raise this when a patch below changes, so old copies are made again.
PATCH_REVISION = 2
TRAP_FILE = "Modules/CalcActiveSkill.lua"
TRAP_CHECK = "elseif skillFlags.trap then\n\t\tskillKeywordFlags = bor(skillKeywordFlags, KeywordFlag.Trap)"
TRAP_CHECK_FIXED = TRAP_CHECK.replace(
    "skillFlags.trap then", "skillFlags.trap or activeSkill.skillTypes[SkillType.TriggeredByTrap] then"
)
HITS_FILE = "Modules/CalcDefence.lua"
HITS_END = "-- Performs all extra defensive calculations ( eg EHP, maxHit )\n"
HITS_FIXED = """-- poe2: count every hit when that takes few enough steps, and only then use PoB2's shortcut.
local numberOfHitsWithShortcut = numberOfHitsToDie
local function numberOfHitsToDie(output, actor, DamageIn)
	DamageIn["cyclesRan"] = true
	local hits = numberOfHitsWithShortcut(output, actor, DamageIn)
	if DamageIn["iterations"] < data.misc.ehpCalcMaxIterationsToCalc then
		return hits
	end
	DamageIn["cyclesRan"] = false
	DamageIn["iterations"] = 0
	if DamageIn["TrackRecoupable"] then
		for _, damageType in ipairs(dmgTypeList) do
			output[damageType.."RecoupableDamageTaken"] = 0
		end
	end
	if DamageIn["TrackLifeLossOverTime"] then
		output["LifeLossLostOverTime"] = 0
		output["LifeBelowHalfLossLostOverTime"] = 0
	end
	return numberOfHitsWithShortcut(output, actor, DamageIn)
end

"""


class Problem(Exception):
    """Something the person who runs this can act on."""


def count_trap_damage(source):
    """PoB2 0.26.0 does not tag trap explosions as traps, so "Trap Damage" does nothing to them."""
    if "SkillType.TriggeredByTrap" in source:
        raise Problem("PoB2 now handles TriggeredByTrap itself. Check that trap damage counts, then remove the patch in pob.py.")
    if source.count(TRAP_CHECK) != 1:
        raise Problem(f"PoB2 changed {TRAP_FILE}: the trap damage patch in pob.py no longer fits.")
    return source.replace(TRAP_CHECK, TRAP_CHECK_FIXED)


def count_every_hit(source):
    """PoB2 0.26.0 skips hits to find out how many you survive, and skips less with recoup. With energy shield and mana
    in play, "Recouped as Life" then seems to cost survival."""
    if "local function numberOfHitsToDie(output, actor, DamageIn)" not in source or source.count(HITS_END) != 1:
        raise Problem(f"PoB2 changed {HITS_FILE}: the patch in pob.py that counts every hit no longer fits.")
    return source.replace(HITS_END, HITS_FIXED + HITS_END)


PATCHES = {TRAP_FILE: count_trap_damage, HITS_FILE: count_every_hit}


def checkout(wanted=WANTED, version=VERSION):
    """These files of PoB2's repository, at the tag of this version."""
    source = CACHE / f"pob-{version}-source"
    source.mkdir(parents=True, exist_ok=True)

    def git(*arguments):
        subprocess.run(["git", "-c", "core.autocrlf=false", *arguments], cwd=source, check=True)

    git("init", "--quiet")
    git("sparse-checkout", "set", "--no-cone", *wanted)
    git("fetch", "--quiet", "--depth", "1", "--filter=blob:none", REPO, f"refs/tags/v{version}")
    git("checkout", "--quiet", "FETCH_HEAD")
    return source


def from_repository(folder):
    """Laid out like the installed program, which has everything in one folder."""
    source = checkout()
    shutil.copytree(source / "src", folder)
    shutil.copytree(source / "runtime/lua", folder / "lua")
    for name in ("manifest.xml", "LICENSE.md"):
        shutil.copy(source / name, folder)


def prepare(copy=CACHE / f"pob-{VERSION}-patch{PATCH_REVISION}", fill=from_repository):
    """Returns the patched copy, and makes it the first time. fill puts PoB2 in a folder that doesn't exist yet."""
    ready = copy / ".ready"
    if ready.exists():
        return copy
    print(f"Preparing {copy.name}. This happens once.")
    shutil.rmtree(copy, ignore_errors=True)
    fill(copy)
    for name, patch in PATCHES.items():
        source = (copy / name).read_bytes().decode("utf-8").replace("\r\n", "\n")
        (copy / name).write_bytes(patch(source).encode("utf-8"))
    ready.touch()
    return copy


if __name__ == "__main__":
    print(prepare())
