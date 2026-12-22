-- What PoB2 0.27.0 leaves out of the game's data. Every part looks whether it is still needed, so a PoB2 that fills a gap
-- itself is left alone.
local gaps = {}

-- PoB2 tags the throw as a hazard but not the explosion, so "Hazard Damage" would do nothing.
local function countHazardDamage()
	for _, skill in pairs(data.skills) do
		if skill.skillTypes and skill.skillTypes[SkillType.TriggeredByTrap] then
			skill.skillTypes[SkillType.Hazard] = true
		end
	end
end

-- Damage parts of player skills that come without flags, which PoB2 only fills in as attacks: 323 in PoB2 0.26.0, where "Area
-- Damage" did nothing to a trap, and 2 in 0.27.0, Minion Instability and Midnight Zenith. The game's own stats and tags say what
-- they are.
local STAT_FLAGS = { is_area_damage = "area", base_is_projectile = "projectile" }
local function fillFlags()
	for _, skill in pairs(data.skills) do
		local types = skill.skillTypes or {}
		if not skill.support and (types[SkillType.Hit] or types[SkillType.Damage] or types[SkillType.Attack]) then
			for _, set in ipairs(skill.statSets or {}) do
				if set.baseFlags and not next(set.baseFlags) then
					for _, stat in ipairs(set.stats or {}) do
						if STAT_FLAGS[stat] then set.baseFlags[STAT_FLAGS[stat]] = true end
					end
					if types[SkillType.Spell] then set.baseFlags.spell = true end
					if types[SkillType.Melee] and not set.baseFlags.projectile then set.baseFlags.melee = true end
				end
			end
		end
	end
end

-- Stats of supports that PoB2 has no meaning for.
local function readSupports()
	for stat, map in pairs(dofile(os.getenv("POE2_LUA") .. "/unread.lua")) do
		data.skillStatMap[stat] = data.skillStatMap[stat] or map
	end
end

-- A curse in Blasphemy costs no mana in the game. PoB2 gives it the cost it has when you cast it.
local function freeCursesInBlasphemy()
	local stat = "curse_supported_by_blasphemy"
	data.skillStatMap[stat] = data.skillStatMap[stat] or { { name = "HasNoCost", type = "FLAG", value = true, flags = 0, keywordFlags = 0 } }
end

function gaps.fill()
	countHazardDamage()
	fillFlags()
	readSupports()
	freeCursesInBlasphemy()
end

return gaps
