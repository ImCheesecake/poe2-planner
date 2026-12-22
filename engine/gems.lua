-- Skills and supports: which fit, what they say, and putting them on and off without changing the build.
local gems = {}

-- The game has gems that can't be found any more. PoB2 keeps them, without a tier.
local function canBeFound(gem)
	local effect = gem.grantedEffect
	return not (effect.fromItem or effect.fromTree or effect.legacy or effect.hidden) and (effect.isLineage or (gem.Tier or 0) > 0)
end

function gems.levelFor(effect, highest, characterLevel)
	local level = math.min(highest or 1, #effect.levels)
	while level > 1 and (effect.levels[level].levelRequirement or 0) > characterLevel do
		level = level - 1
	end
	return level
end

function gems.instance(gem, level)
	return {
		level = level or gem.naturalMaxLevel, quality = 0, count = 1, enabled = true, enableGlobal1 = true, enableGlobal2 = true,
		gemId = gem.id, nameSpec = gem.name, skillId = gem.grantedEffectId, gemData = gem,
		-- PoB2 only fills this in on a rebuild. Without it a what-if leaves out the attributes the support needs.
		supportEffect = gem.grantedEffect.support and { grantedEffect = gem.grantedEffect } or nil,
	}
end

function gems.isSupport(entry)
	local effect = entry.gemData and entry.gemData.grantedEffect or entry.grantedEffect
	return effect and effect.support
end

-- Whether PoB2 can count damage of a skill: a hit, an attack or a minion.
function gems.canHit(active)
	return active.skillTypes[SkillType.Damage] or active.skillTypes[SkillType.Attack] or active.minion ~= nil
end

-- A part's name: the stat set of the group's first skill, like "explosion", or another skill of the group, like "Living Bomb"
-- of Spellslinger, with its stat set.
local function nameOf(part)
	local label = part.set and part.effect.statSets[part.set].label:lower()
	if (part.active or 1) == 1 then return label end
	local name = part.effect.name
	return label and label ~= name:lower() and name .. ", " .. label or name
end

-- The gem a listed skill comes from, as the group holds it now. PoB2's list of a weapon set that isn't out can still name an older
-- copy of it, and a part chosen on that copy changes nothing.
local function gemOf(group, active)
	local source = active.activeEffect.srcInstance
	local twin
	for _, entry in ipairs(group.gemList or {}) do
		if entry == source then return entry end
		if source and entry.skillId and entry.skillId == source.skillId then twin = twin or entry end
	end
	return twin or source
end

-- The parts of a group PoB2 can measure, in its order: each skill in it that can hit, like the spells in Spellslinger, or else
-- each skill, like Blasphemy and the curse it holds, with the stat sets of each, like the projectile and the explosion of
-- Bonestorm. PoB2 measures the skill the group's mainActiveSkill points at, with its chosen stat set. Without PoB2's list of
-- the group's skills, which it makes only for the weapon set that is out, the stat sets of the first skill.
function gems.partsOf(group)
	local parts = {}
	local function add(active, effect, entry)
		local sets = effect.statSets or {}
		for set = 1, math.max(#sets, 1) do
			parts[#parts + 1] = { active = active, set = #sets > 1 and set or nil, effect = effect, entry = entry }
		end
	end
	-- PoB2 can list two skills by one name, like the two Living Lightnings of the support Living Lightning II. The first stands
	-- for both.
	local list = group.displaySkillList or {}
	local function addEach(isPart)
		local seen = {}
		for index, active in ipairs(list) do
			local effect = active.activeEffect.grantedEffect
			if isPart(active) and not seen[effect.name] then add(index, effect, gemOf(group, active)) end
			seen[effect.name] = true
		end
	end
	addEach(gems.canHit)
	if not parts[1] then addEach(function() return true end) end
	if not parts[1] then
		for _, entry in ipairs(group.gemList or {}) do
			local effect = entry.gemData and entry.gemData.grantedEffect or entry.grantedEffect
			if effect and not effect.support then
				add(nil, effect, entry)
				break
			end
		end
	end
	for _, part in ipairs(parts) do part.name = nameOf(part) end
	return parts
end

-- The part chosen last for each group.
local chosenOf = setmetatable({}, { __mode = "k" })

-- Makes PoB2 measure one part of a group, and returns that part.
function gems.choosePart(group, number)
	local part = gems.partsOf(group)[number]
	chosenOf[group] = part
	if not part then return end
	if part.active then group.mainActiveSkill = part.active end
	-- A new table, because the copy of the group that everything goes back to holds the same one.
	if part.set and part.entry then part.entry.statSet = { [part.effect.id] = part.set } end
	return part
end

-- The part chosen last for the group: the one PoB2 is to measure.
function gems.chosenPart(group) return chosenOf[group] end

-- The part PoB2 measures now.
function gems.currentPart(group)
	for number, part in ipairs(gems.partsOf(group)) do
		local set = part.entry and part.entry.statSet and part.entry.statSet[part.effect.id] or 1
		if (not part.active or part.active == (group.mainActiveSkill or 1)) and (not part.set or part.set == set) then return number end
	end
	return 1
end

-- Runs a question while the group holds other gems, then puts the old ones back.
function gems.with(group, list, run)
	local old, shown = group.gemList, group.displayGemList
	group.gemList = list
	local ok, result = pcall(run)
	group.gemList, group.displayGemList = old, shown
	if not ok then error(result, 0) end
	return result
end

-- The group's gems with one support out and one in. Without a place to put it, it goes last.
function gems.swapped(group, out, put)
	local list, done = {}, put == nil
	for _, entry in ipairs(group.gemList) do
		if out and entry.gemId == out and gems.isSupport(entry) then
			if not done then list[#list + 1] = gems.instance(data.gems[put]) end
			out, done = nil, true
		else
			list[#list + 1] = entry
		end
	end
	if not done then list[#list + 1] = gems.instance(data.gems[put]) end
	return list
end

function gems.holds(list, id)
	for _, entry in ipairs(list) do
		if entry.gemId == id then return true end
	end
	return false
end

function gems.supports(group)
	local list = {}
	for _, entry in ipairs(group.gemList) do
		if gems.isSupport(entry) then list[#list + 1] = entry end
	end
	return list
end

-- Two supports of one family can't be on the same skill.
function gems.sameFamily(a, b)
	for _, one in ipairs(a.grantedEffect.gemFamily or {}) do
		for _, other in ipairs(b.grantedEffect.gemFamily or {}) do
			if one == other then return true end
		end
	end
	return a == b
end

function gems.fits(support, group)
	for _, active in ipairs(group.displaySkillList or {}) do
		if calcLib.canGrantedEffectSupportActiveSkill(support.grantedEffect, active) then return true end
	end
	return false
end

function gems.fitting(group)
	local list = {}
	for _, gem in pairs(data.gems) do
		if gem.grantedEffect.support and canBeFound(gem) and gems.fits(gem, group) then list[#list + 1] = gem end
	end
	table.sort(list, function(a, b) return a.name < b.name end)
	return list
end

function gems.skills()
	local list = {}
	for _, gem in pairs(data.gems) do
		local effect = gem.grantedEffect
		if not effect.support and canBeFound(gem) and (effect.levels[1].levelRequirement or 0) <= build.characterLevel then
			list[#list + 1] = gem
		end
	end
	table.sort(list, function(a, b) return a.name < b.name end)
	return list
end

-- What the gem says in the game.
function gems.lines(gem)
	local lines, effect = {}, gem.grantedEffect
	for _, set in ipairs(effect.statSets or {}) do
		local stats = calcLib.buildSkillInstanceStats(gems.instance(gem), effect, set)
		for _, line in ipairs(build.data.describeStats(stats, set.statDescriptionScope)) do
			lines[#lines + 1] = line
		end
	end
	return lines
end

-- Calls visit(name, what PoB2 makes of it) for every stat of a gem.
local function eachStat(gem, visit)
	for _, set in ipairs(gem.grantedEffect.statSets or {}) do
		for _, list in ipairs({ set.constantStats or {}, set.stats or {} }) do
			for _, stat in ipairs(list) do
				local name, value = stat, nil
				if type(stat) == "table" then name, value = stat[1], stat[2] end
				-- A stat that was turned off in the game stays in its data with a zero.
				if value ~= 0 then visit(name, set.statMap[name]) end
			end
		end
	end
end

-- Not situations: how many supports a skill has and which weapons are out is something you test.
local function isChoice(var) return var == "SupportCount" or var:find("^WeaponSet") end

-- What a count is when the situation is there: one skill of an element, not all of them.
local COUNTS = { DifferentElementalSkillUsedRecently = 1 }

-- The situations a support waits for, as PoB2 names them: FullMana for you, enemy:Bleeding for the enemy, count:Rage=10 for
-- something you need enough of.
function gems.situations(gem)
	local found, seen = {}, {}
	local function add(name, var)
		if not seen[name] and not isChoice(var) then seen[name] = true found[#found + 1] = name end
	end
	local function look(value, onEnemy)
		if type(value) ~= "table" or seen[value] then return end
		seen[value] = true
		-- PoB2 puts a debuff on the enemy, so what it waits for is about the enemy as well.
		for _, tag in ipairs(value) do
			onEnemy = onEnemy or type(tag) == "table" and tag.effectType == "Debuff"
		end
		local var = value.varList and value.varList[1] or value.var
		if (value.type == "Condition" or value.type == "ActorCondition" and value.actor == "enemy") and not value.neg then
			for _, name in ipairs(value.varList or { value.var }) do
				add(((onEnemy or value.type == "ActorCondition") and "enemy:" or "") .. name, name)
			end
		elseif value.type == "MultiplierThreshold" and value.threshold and not value.actor and not value.upper then
			add("count:" .. var .. "=" .. value.threshold, var)
		elseif value.type == "Multiplier" and COUNTS[var] then
			add("count:" .. var .. "=" .. COUNTS[var], var)
		end
		for _, inner in pairs(value) do look(inner, onEnemy) end
	end
	eachStat(gem, function(_, map) look(map) end)
	return found
end

-- The game's lines for what a gem does that PoB2 has no meaning for, in its maps or ours (unread.lua), about anything.
function gems.unread(gem)
	local lines, effect = {}, gem.grantedEffect
	for _, set in ipairs(effect.statSets or {}) do
		local missing, any = {}, false
		for name, value in pairs(calcLib.buildSkillInstanceStats(gems.instance(gem), effect, set)) do
			if value ~= 0 and not set.statMap[name] and not data.skillStatMap[name] then missing[name], any = value, true end
		end
		if any then
			for _, line in ipairs(build.data.describeStats(missing, set.statDescriptionScope)) do lines[#lines + 1] = line end
		end
	end
	return lines[1] and lines or nil
end

return gems
