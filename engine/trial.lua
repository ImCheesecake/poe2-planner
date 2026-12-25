-- Keeps PoB2 open on one character. Every line on stdin is a question about a set of changes, on top of what the character has.
lib = dofile(os.getenv("POE2_LUA") .. "/lib.lua")
tree = dofile(os.getenv("POE2_LUA") .. "/tree.lua")
local function own(name) return dofile(os.getenv("POE2_LUA") .. "/" .. name .. ".lua") end
local gems, points, flasks, bases, numbers, sources = own("gems"), own("points"), own("flasks"), own("bases"), own("numbers"), own("sources")
local measured, numbering = own("measured"), own("numbering")(gems)
lib.loadCharacter()
local refresh, wear, acts = own("refresh"), own("wear"), own("acts")
local skills, strongest = own("skills")(gems, refresh), own("strongest")(gems)
flasks.listen()
sources.listen()
measured.listen()
local dkjson = require("dkjson")
local ATTRIBUTES = { { "Strength", "Str" }, { "Dexterity", "Dex" }, { "Intelligence", "Int" } }
local config = build.configTab.input

local ACT, ACT_GUESS = acts.start()
local START_SET = build.itemsTab.activeItemSet.weaponSet

-- PoB2's Configuration tab shows an option only when something in the build reads it, like a support that needs the enemy
-- pinned. A code can tick more, and those change nothing. PoB2 knows what the build reads only after its own first
-- calculation, which our refresh replaces later.
local function isShownInPoB2(name)
	local control = build.configTab.varControls[name]
	if not control then return false end
	-- PoB2 also shows an option the build can't use while it is ticked, so you can untick it. So ask as if it weren't.
	local input = build.configTab.configSets[build.configTab.activeConfigSetId].input
	local ticked = input[name]
	input[name] = nil
	local shown = control.shown()
	input[name] = ticked
	return shown
end

-- The character's own PoB2 settings: the enemy, and the boxes that are ticked. The page shows them and can turn them off.
local START_CONFIG, TICKED, ENEMIES = {}, {}, {}
for key, value in pairs(config) do START_CONFIG[key] = value end
for _, option in ipairs(require("Modules.ConfigOptions")) do
	if option.var == "enemyIsBoss" then
		for index, choice in ipairs(option.list) do ENEMIES[index] = { value = choice.val, label = numbers.plain(choice.label) } end
		START_CONFIG.enemyIsBoss = START_CONFIG.enemyIsBoss or option.list[option.defaultIndex].val
	-- PoB2 ticks some boxes for skills nobody may have, like Bypass CD?. Only what the character's settings tick counts.
	elseif option.type == "check" and option.var and not option.defaultState and START_CONFIG[option.var] == true and isShownInPoB2(option.var) then
		TICKED[#TICKED + 1] = { name = option.var, label = numbers.plain(option.label) }
	end
end
local spec, tab = build.spec, build.itemsTab
local startTree, startItems, trialItems, startSkills = spec:CreateUndoState(), {}, {}, build.skillsTab:CreateUndoState()
for name, slot in pairs(tab.slots) do
	startItems[name] = slot.selItemId
end
local startGroups = {}
for _, group in ipairs(build.skillsTab.socketGroupList) do
	startGroups[group.displayLabel or ""] = true
end

local function read(raw)
	-- PoB2 stops on text that only starts like an item.
	local ok, item = pcall(function() return new("Item"):Item(raw) end)
	return ok and item.base and item or nil
end

local function listLines(item)
	local lines = {}
	for _, kind in ipairs(bases.LINES) do
		for index, line in ipairs(item[kind] or {}) do
			local text = line.range and itemLib.applyRange(line.line, line.range, line.valueScalar, line.corruptedRange) or line.line
			lines[#lines + 1] = { kind = kind, index = index, text = text, unread = line.extra ~= nil }
		end
	end
	return lines
end

-- The item without the lines in off, and with the texts in add.
local function edit(raw, off, add)
	local item = read(raw)
	local lines = listLines(item)
	for index = #lines, 1, -1 do
		if off[index] then
			table.remove(item[lines[index].kind], lines[index].index)
		end
	end
	local text = item:BuildRaw()
	for _, line in ipairs(add) do
		text = text .. "\n" .. line
	end
	return read(text)
end

local function isAvailable(slot)
	if slot.nodeId then
		return build.spec.allocNodes[slot.nodeId] ~= nil
	elseif slot.weaponSet then
		return slot.weaponSet <= build.itemsTab:GetWeaponSetCount()
	end
	return type(slot.shown) ~= "function" or slot.shown()
end

local function worn(slot)
	return build.itemsTab.items[slot.selItemId]
end

-- How many lines of an item PoB2 can't read.
local function unreadIn(item)
	local count = 0
	for _, line in ipairs(item and listLines(item) or {}) do count = count + (line.unread and 1 or 0) end
	return count
end

local function nameOf(item)
	return item and (item.title or item.name)
end

local function slotsFor(item)
	local slots = {}
	for _, slot in ipairs(build.itemsTab.orderedSlots) do
		local there = worn(slot)
		if isAvailable(slot) and not slot.inactive and (there or not slot.slotName:find("Swap")) and build.itemsTab:IsItemValidForSlot(item, slot.slotName) then
			slots[#slots + 1] = slot
		end
	end
	return slots
end

local function with(set, key, value)
	local copy = {}
	for index, entry in pairs(set) do
		copy[index] = entry
	end
	copy[key] = value
	return copy
end

local skill, calculate, current, state, addSituation
-- The part of each skill that its numbers are about, by the name of the skill.
local which = {}
-- The parts of other skills whose numbers a question also wants, like { skill = "Bonestorm", part = 2 }. Each costs one more
-- calculation for everything measured.
local also = {}

-- The skill the stats are about. An item can grant it, so it can be missing while another item is on. An item can also
-- bring one you have already: the copy with your supports counts.
local function findSkill(name) return lib.findSkill(name or skill) end

-- Damage a second holds everything the skill does: its hits, what burns, bleeds and poisons, and what culling saves.
-- Where PoB2 has no damage a second, or it misleads, it is the damage of one hit. A skill that hits nothing, like the
-- debuff of Essence Drain, has only damage a second.
local function isOnlyOverTime(output) return (output.TotalDot or 0) > 0 and (output.AverageHit or 0) == 0 end
local function isPerSecond(output)
	return isOnlyOverTime(output) or lib.request.profile.metric ~= "AverageDamage" and not output.isAverage and (output.TotalDPS or 0) ~= 0
end
local function ownDamage(output) return isPerSecond(output) and output.CombinedDPS or output.AverageDamage or 0 end
-- What one minion of the skill does a second.
local function minionDamage(output) return output.Minion and output.Minion.CombinedDPS or 0 end
-- A skill that only brings minions is as good as one of them.
local function isOfMinion(output) return ownDamage(output) == 0 and minionDamage(output) > 0 end
local function damageOf(output)
	if output.skillIsMissing then return 0 end
	return isOfMinion(output) and minionDamage(output) or ownDamage(output)
end
-- The number of PoB2's that the damage is, so it is there once.
local function damageFrom(output)
	if output.skillIsMissing then return nil end
	if isOfMinion(output) then return "minion:CombinedDPS" end
	return isPerSecond(output) and output.CombinedDPS and "CombinedDPS" or "AverageDamage"
end

local function change(new, old)
	local function one(a, b) return math.floor(lib.percent(a or 0, b or 0) * 10 + 0.5) / 10 end
	return { one(damageOf(new), damageOf(old)), one(new.TotalEHP, old.TotalEHP) }
end

local function shortages(new, old)
	local found = {}
	for _, names in ipairs(ATTRIBUTES) do
		local has, needs = new[names[2]] or 0, new["Req" .. names[2]] or 0
		if has < needs and (old[names[2]] or 0) >= (old["Req" .. names[2]] or 0) then
			found[#found + 1] = { names[1], has, needs }
		end
	end
	return found
end

local function perOf(output) return (isPerSecond(output) or isOfMinion(output)) and "second" or "hit" end

-- The number of the part of a skill its numbers are about: the one asked for, or else the one PoB2 has chosen.
local function partOf(name)
	if which[name] then return which[name] end
	local _, group = findSkill(name)
	return group and numbering.at(name, group, gems.currentPart(group)) or 1
end
local function prefixOf(name) return name .. "|" .. partOf(name) .. "|" end

-- Every number of the skill the question is about and of the character, under the names in numbers.lua.
local function stats(output)
	local result = numbers.read(output, not output.skillIsMissing and prefixOf(skill) or nil, damageOf(output), damageFrom(output))
	for id, value in pairs(output.also or {}) do result[id] = value end
	-- Crits that do nothing extra. The gem says so, PoB2 writes it as no damage at all.
	local crit = prefixOf(skill) .. "CritMultiplier"
	if result[crit] == 0 then result[crit] = 1 end
	return result
end

-- The flags of a skill, which decide some names and what PoB2's tooltip shows.
local function flagsOf(name)
	local _, group = findSkill(name)
	local list = group and group.displaySkillList or {}
	local active = list[math.min(#list, group and group.mainActiveSkill or 1)]
	return active and (active.skillFlags or active.activeEffect and active.activeEffect.statSet and active.activeEffect.statSet.skillFlags) or {}
end

-- The numbers PoB2's own tooltip would show for this change, in its order.
local function shownOf(new, old)
	if new.skillIsMissing or old.skillIsMissing then return {} end
	return numbers.compared(new, old, flagsOf(skill), prefixOf(skill))
end

-- The numbers that are different, as after minus before.
local function moved(new, old) return numbers.moved(stats(new), stats(old)) end

local function reset()
	-- PoB2 goes on working in the table it gets, so without a copy the start would collect the choices on attribute
	-- nodes from everything tried.
	local fresh = with(startTree, "hashOverrides", copyTable(startTree.hashOverrides, true))
	spec:RestoreUndoState(fresh)
	for name, id in pairs(startItems) do
		if tab.slots[name].selItemId ~= id then
			tab.slots[name]:SetSelItemId(id)
		end
	end
	for _, item in ipairs(trialItems) do wear.forget(item) end
	trialItems = {}
	build.skillsTab:RestoreUndoState(startSkills)
	startSkills = build.skillsTab:CreateUndoState()
end

local function toSet(list)
	local set = {}
	for _, index in ipairs(list or {}) do
		set[index] = true
	end
	return set
end

local function taken()
	local ids = {}
	for id, node in pairs(spec.allocNodes) do
		ids[id] = node
	end
	return ids
end

local function minus(a, b)
	local list = {}
	for id, node in pairs(a) do
		if not b[id] then list[#list + 1] = node end
	end
	return list
end

-- The text of the item a question is about: pasted, or worn by the character before any change.
local function source(entry)
	if entry.text then
		local item = read(entry.text)
		return item and item:BuildRaw()
	end
	local there = tab.items[startItems[entry.slot] or 0]
	return there and there:BuildRaw()
end

-- A skill instead of one you have, or next to them. The stats stay about the main skill, unless that is the one replaced.
local function trySkill(entry, done)
	local gem, index, old = data.gems[entry.gem]
	if entry.instead then
		index, old = findSkill(entry.instead)
		if not old then return "You don't have " .. entry.instead .. " any more." end
	end
	local wasMain = old and index == findSkill()
	done.name, done.instead, done.level = gem.name, entry.instead, skills.put(gem, old)
	if wasMain then skill = gem.name end
end

-- Takes a node and the way to it. Returns why not, when it can't.
local function takeNode(node, colour, option)
	local path = points.path(node, colour)
	if not path then return "Can't be reached with " .. (colour or "normal") .. " points." end
	points.take(node, path, colour, option)
end

-- Why an off hand can't go on.
local function noRoom(slot) return "It doesn't go with " .. nameOf(worn(wear.mainHand(slot))) .. "." end

local function applyChange(entry)
	local before, done = taken(), { name = entry.name, kind = entry.kind }
	if entry.kind == "skill" then
		local problem = trySkill(entry, done)
		if problem then return { kind = "skill", name = entry.name, error = problem } end
	elseif entry.kind == "support" then
		local _, group = findSkill(entry.skill)
		if not group then return { kind = "support", name = entry.name, error = "You don't have " .. entry.skill .. " any more." } end
		group.gemList = gems.swapped(group, entry.out, entry.put)
		build.skillsTab:ProcessSocketGroup(group)
		done.name, done.group, done.put, done.out = data.gems[entry.put or entry.out].name, group, entry.put, entry.out
	elseif entry.kind == "item" then
		local slot, raw = tab.slots[entry.slot], source(entry)
		if not slot or not raw then return { kind = "item", error = "This item can't go there." } end
		local item, socket = edit(raw, toSet(entry.off), entry.add or {}), slot.nodeId and spec.nodes[slot.nodeId]
		if socket and not socket.alloc then
			local problem = takeNode(socket)
			if problem then return { kind = "item", error = problem } end
			done.added, done.removed = minus(taken(), before), {}
		end
		if not wear.fits(slot, item) then return { kind = "item", name = nameOf(item), error = noRoom(slot) } end
		trialItems[#trialItems + 1] = item
		done.slot, done.old, done.stops = slot, worn(slot), wear.stops(slot, item)
		wear.put(slot, item)
		done.name = nameOf(item)
	else
		local node = spec.nodes[entry.id]
		if not node then return { kind = entry.kind, error = "PoB2 doesn't know this node." } end
		done.name = node.dn
		if entry.kind == "take" and not node.alloc then
			local problem = takeNode(node, entry.colour, entry.option)
			if problem then return { kind = "take", name = node.dn, error = problem } end
			done.name, done.colour = node.dn, node.ascendancyName and "ascendancy" or lib.COLOUR_NAMES[node.allocMode or 0]
		elseif entry.kind == "refund" and node.alloc then
			done.colour = node.ascendancyName and "ascendancy" or lib.COLOUR_NAMES[node.allocMode or 0]
			tree.refund(node)
		end
		done.added, done.removed = minus(taken(), before), minus(before, taken())
	end
	return done
end

-- In the browser a click can stop a question that takes long. From then on nothing is measured any more.
local isStopped = false
local function goOn()
	isStopped = isStopped or pageStops ~= nil and pageStops()
	if isStopped then error("stopped", 0) end
end

local function measure()
	goOn()
	points.dropReservations()
	refresh()
	local index = findSkill()
	if build.mainSocketGroup ~= (index or 1) then
		build.mainSocketGroup = index or 1
		refresh()
	end
	-- After the refresh, because a skill that was just put in has no name before it. The main skill always gets its part, as
	-- PoB2's own choice can be a skill that is none, like Spellslinger.
	local _, main = findSkill()
	local _, isMainGone = nil, false
	if main then _, isMainGone = numbering.choose(skill, main, partOf(skill)) end
	for name, part in pairs(which) do
		local _, group = findSkill(name)
		if group and group ~= main then numbering.choose(name, group, part) end
	end
	local whatIf, output = build.calcsTab.calcs.getMiscCalculator(build)
	local group = build.skillsTab.socketGroupList[build.mainSocketGroup]
	-- The other skills, each measured as the main one with the same change. A skill another skill takes the place of does
	-- nothing.
	local function alsoOf(override)
		local found = {}
		for _, each in ipairs(also) do
			local place, other = findSkill(each.skill)
			if other and not skills.isReplaced(other) then
				local before = partOf(each.skill)
				local part, isGone = numbering.choose(each.skill, other, each.part)
				local result
				if not isGone then
					result, isGone = measured.part(function()
						GlobalCache.cachedData.CALCULATOR.radiusJewelData = nil
						return whatIf(with(override or {}, "mainSocketGroup", place))
					end, other, part)
				end
				for id, value in pairs(isGone and {} or numbers.read(result, each.skill .. "|" .. each.part .. "|", damageOf(result), damageFrom(result))) do
					if id:find("|", 1, true) then found[id] = value end
				end
				numbering.choose(each.skill, other, before)
			end
		end
		return found
	end
	flasks.add(output)
	output.set = group and build.skillsTab:GetSocketGroupWeaponSet(group)
	output.skillIsMissing = (index == nil or isMainGone) or nil
	if also[1] then output.also = alsoOf({}) end
	calculate = function(override)
		goOn()
		local place = override and override.mainSocketGroup or build.mainSocketGroup
		local measuredGroup = build.skillsTab.socketGroupList[place]
		local isGoneBefore = place == build.mainSocketGroup and isMainGone
		return sources.sharedBy(function()
			local result, isGone = measured.part(function()
				-- PoB2 0.27.0 leaves out the first node in the radius of a jewel when this still holds another jewel.
				GlobalCache.cachedData.CALCULATOR.radiusJewelData = nil
				return flasks.add(whatIf(override), override)
			end, measuredGroup, not isGoneBefore and measuredGroup and gems.chosenPart(measuredGroup) or nil)
			result.skillIsMissing = (index == nil or isGoneBefore or isGone) or nil
			if also[1] then result.also = alsoOf(override) end
			return result
		end)
	end
	return output
end

-- Whether something is true with one of the weapon sets out.
local function inAnySet(isTrue)
	local out = tab.activeItemSet.weaponSet
	local ok, found = pcall(function()
		for number = 1, tab:GetWeaponSetCount() do
			tab.activeItemSet.weaponSet = number
			if isTrue() then return true end
		end
	end)
	tab.activeItemSet.weaponSet = out
	if not ok then error(found, 0) end
	return found
end

-- Measures what a question puts on for a moment, and leaves the what-ifs about the rest alone.
local function measureApart()
	local before = calculate
	local ok, output = pcall(measure)
	calculate = before
	if not ok then error(output, 0) end
	return output
end

-- Makes a situation true, like FullMana for you, enemy:Bleeding for the enemy, count:Rage=10 or use:Charm 1. Returns how
-- to end it again.
function addSituation(name)
	local used = tab.slots[name:match("^use:(.+)") or ""]
	if used then
		used.active = true
		return function() used.active = false end
	end
	local what, count = name:match("^count:(%w+)=(%d+)$")
	if what then
		build.configTab.modList:NewMod("Multiplier:" .. what, "BASE", tonumber(count), "Config")
		return function() table.remove(build.configTab.modList) end
	end
	local enemy = name:match("^enemy:(.+)")
	local list = enemy and build.configTab.enemyModList or build.configTab.modList
	list:NewMod("Condition:" .. (enemy or name), "FLAG", true, "Config")
	return function() table.remove(list) end
end

local function withGems(group, list)
	return gems.with(group, list, function() return calculate({}) end)
end

-- What one list of supports gives over another in each of these situations.
local function gainsIn(names, group, list, old)
	local found = {}
	for _, name in ipairs(names) do
		local undo = addSituation(name)
		local ok, gain = pcall(function()
			local new, before = withGems(group, list), withGems(group, old)
			return { name = name, worth = change(new, before), damage = damageOf(new) - damageOf(before), diff = moved(new, before), shown = shownOf(new, before) }
		end)
		undo()
		if ok then found[#found + 1] = gain end
	end
	return found
end

-- The situations where a support gives something, when it gives nothing as things are now. Pass the gain if it is known.
local function waitsFor(gem, group, list, without, gain)
	local situations, found = gems.situations(gem), {}
	if not situations[1] then return nil end
	local function measured(gemList) return withGems(group, gemList) end
	local always = gain or change(measured(list), measured(without))
	if always[1] ~= 0 or always[2] ~= 0 then return nil end
	for _, gain in ipairs(gainsIn(situations, group, list, without)) do
		if gain.worth[1] ~= 0 or gain.worth[2] ~= 0 then found[#found + 1] = gain end
	end
	table.sort(found, function(a, b) return a.damage > b.damage end)
	return found[1] and found
end

-- Whether PoB2's settings put a condition in a list of mods. Those lists are plain lists, not keyed by name.
local function isSet(list, condition)
	for _, mod in ipairs(list) do
		if mod.name == condition and mod.value then return true end
	end
	return false
end

-- The situations a gem waits for that are on now, from your settings or the switches of the page.
local function situationsOn(gem)
	local found = {}
	for _, name in ipairs(gems.situations(gem)) do
		local enemy = name:match("^enemy:(.+)")
		local list = enemy and build.configTab.enemyModList or build.configTab.modList
		if not name:find("^count:") and isSet(list, "Condition:" .. (enemy or name)) then found[#found + 1] = name end
	end
	return found[1] and found or nil
end

-- What the supports of a skill wait for, each measured with that skill as the main one. Kept once all of it is known, as the
-- page can stop a question halfway.
local waits = {}
local function waitsOf(name, group, settings)
	local waiting = {}
	for _, entry in ipairs(gems.supports(group)) do
		if gems.situations(entry.gemData)[1] then waiting[#waiting + 1] = entry end
	end
	if not waiting[1] then return waiting end
	local key = name .. "|" .. partOf(name) .. settings
	if waits[key] then return waits[key] end
	skill = name
	measure()
	local found = {}
	for _, entry in ipairs(waiting) do
		local gains = waitsFor(entry.gemData, group, group.gemList, gems.swapped(group, entry.gemId, nil))
		if gains and gains[1].damage > 0 then found[#found + 1] = gains[1].name end
	end
	waits[key] = found
	return found
end

-- What the supports you use wait for, on every skill. They are there because they work, so that counts, and it counts the
-- same whichever skill a question is about.
local function waitsOfYours(settings)
	local main, found = skill, {}
	for index, group in ipairs(build.skillsTab.socketGroupList) do
		local name = group.displayLabel and group.displayLabel:match("^[^,]+")
		if name and group.enabled and findSkill(name) == index then
			for _, situation in ipairs(waitsOf(name, group, settings)) do found[#found + 1] = situation end
		end
	end
	skill = main
	measure()
	return found
end

-- The situations that count by themselves: with assume those of your own supports, and those of what you test. skip says
-- which ones not to count.
local function assumed(request, settings)
	local found, on, skip = {}, {}, {}
	for _, name in ipairs(request.when or {}) do on[name] = true end
	for _, name in ipairs(request.skip or {}) do skip[name] = true end
	local function add(names)
		for _, name in ipairs(names) do
			if not on[name] then
				on[name] = true
				found[#found + 1] = { name = name, on = not skip[name] }
			end
		end
	end
	if request.assume then add(waitsOfYours(settings)) end
	for _, entry in ipairs(request.changes or {}) do add(entry.needs or {}) end
	return found
end

-- Puts PoB2 in the state a question is about, once for all questions about the same state.
local now, partsOfBuild = {}, {}
local function enter(request)
	local key = dkjson.encode({ request.skill, request.act, request.when or {}, request.changes or {}, request.set or 0, request.assume or false, request.skip or {}, request.which or {}, request.enemy or false, request.also or {} })
	if state and state.key == key then return end
	state = nil
	skill, which, also = request.skill, request.which or {}, request.also or {}
	tab.activeItemSet.weaponSet = request.set or START_SET
	for name, slot in pairs(tab.slots) do
		if flasks.isUsed(name) then slot.active = false end
	end
	for name, value in pairs(START_CONFIG) do config[name] = value end
	for _, name in ipairs(request.skip or {}) do
		if START_CONFIG[name] == true then config[name] = false end
	end
	config.enemyIsBoss = request.enemy or START_CONFIG.enemyIsBoss
	local enemyChoice = build.configTab.varControls.enemyIsBoss
	if enemyChoice and enemyChoice.SelByValue then enemyChoice:SelByValue(config.enemyIsBoss, "val") end
	local act = request.act or ACT
	config.resistancePenalty = -10 * (act - 1)
	build.configTab:BuildModList()
	for _, name in ipairs(request.when or {}) do
		addSituation(name)
	end
	reset()
	local settings = act .. table.concat(request.when or {}, ",") .. (request.set or "") .. dkjson.encode(request.skip or {}) .. config.enemyIsBoss
	local id = skill .. settings .. dkjson.encode(which) .. dkjson.encode(also)
	-- Without tests the build numbers its parts itself.
	numbering.use()
	local counted = assumed(request, settings)
	for _, situation in ipairs(counted) do
		if situation.on then
			addSituation(situation.name)
			id = id .. "," .. situation.name
		end
	end
	now[id] = now[id] or measure()
	partsOfBuild[id] = partsOfBuild[id] or numbering.ofBuild()
	numbering.use(partsOfBuild[id])
	if now[id].skillIsMissing then error({ said = "PoB2 doesn't list the skill " .. skill .. "." }) end
	-- A main hand goes first, whatever you tested first: it decides what fits in the other hand.
	local done, later = {}, {}
	for index, entry in ipairs(request.changes or {}) do
		if entry.kind == "item" and (entry.slot or ""):find("^Weapon 2") then later[#later + 1] = index else done[index] = applyChange(entry) end
	end
	for _, index in ipairs(later) do done[index] = applyChange(request.changes[index]) end
	current = measure()
	state = { key = key, request = request, done = done, now = now[id], act = act, ways = {}, counted = counted }
end

-- A timeless jewel rewrites the nodes around it, and a what-if leaves those as they are.
local function rewritesNodes(item)
	return item and item.jewelData and item.jewelData.conqueredBy ~= nil or false
end

-- PoB2 keeps the skill of a node in a what-if without that node.
local function bringSkills(nodes)
	for _, node in ipairs(nodes or {}) do
		if (node.grantedSkills or {})[1] then return true end
	end
	return false
end

-- The same question with other lists of tests. Takes longer than what-ifs, but nothing is left out.
local function measuredWith(lists)
	local asked, found = state.request, {}
	for index, changes in pairs(lists) do
		enter(with(asked, "changes", changes))
		found[index] = current
	end
	enter(asked)
	return found
end

local function ids(nodes)
	local list, set, attributes = {}, {}, 0
	for _, node in ipairs(nodes or {}) do
		list[#list + 1] = node.id
		set[node] = true
		attributes = attributes + (node.isAttribute and 1 or 0)
	end
	return list, set, attributes
end

-- What a swap of supports gives in the situations that one of them waits for, on either side of the swap.
local function swapWaits(group, list, old)
	local names, seen = {}, {}
	local function look(one, other)
		for index, entry in ipairs(one) do
			if gems.isSupport(entry) and not gems.holds(other, entry.gemId) then
				local without = { unpack(one) }
				table.remove(without, index)
				for _, gain in ipairs(waitsFor(entry.gemData, group, one, without) or {}) do
					if not seen[gain.name] then names[#names + 1], seen[gain.name] = gain.name, true end
				end
			end
		end
	end
	look(list, old)
	look(old, list)
	return names[1] and gainsIn(names, group, list, old)
end

local OPS = {}

-- The parts of the main skill that do damage, when there is something to choose.
local function partsWithDamage()
	local _, group = findSkill()
	if not group then return nil end
	local found, before = {}, gems.currentPart(group)
	for index, part in ipairs(gems.partsOf(group)) do
		gems.choosePart(group, index)
		if damageOf(calculate({})) > 0 then found[#found + 1] = { id = numbering.at(skill, group, index), name = part.name } end
	end
	gems.choosePart(group, before)
	return #found > 1 and found or nil
end

-- How the page names the numbers of a part of a skill: by its stat set, its damage as a hit or a second, and the names that
-- differ for it, like Cast Rate for a spell. With what PoB2's sidebar shows of it.
local function namedPart(name, part, partName, output)
	local flags = flagsOf(name)
	local sidebar = numbers.sidebar(output, name .. "|" .. part .. "|", flags)
	local named = numbers.namesFor(flags)
	for key, text in pairs(sidebar.names) do named[key] = text end
	return { skill = name, part = part, partName = partName, per = perOf(output), minion = isOfMinion(output) or nil, names = named }, sidebar.shown
end

-- The numbers each ticked box moves. PoB2 offers a box when anything in the build names it, like Ignited for a build that
-- deals no fire damage, so only measuring says whether it does something here.
function OPS.boxes()
	local asked, before, moves = state.request, stats(current), {}
	for _, box in ipairs(TICKED) do
		local skip, isOff = {}, false
		for _, name in ipairs(asked.skip or {}) do
			if name == box.name then isOff = true else skip[#skip + 1] = name end
		end
		if not isOff then skip[#skip + 1] = box.name end
		enter(with(asked, "skip", skip))
		local ids = {}
		for id in pairs(numbers.moved(stats(current), before)) do ids[#ids + 1] = id end
		table.sort(ids)
		moves[#moves + 1] = { name = box.name, ids = ids }
	end
	enter(asked)
	return { boxes = moves }
end

-- Everything before and after the changes, and what each change is worth on its own.
function OPS.try()
	-- An item or a skill can change which skills you have and which weapons they work with, so everything is measured
	-- again without it. The rest goes through PoB2's what-ifs.
	local others = {}
	for index, done in ipairs(state.done) do
		if done.slot or done.level or bringSkills(done.added) or bringSkills(done.removed) then
			others[index] = { unpack(state.request.changes) }
			table.remove(others[index], index)
		end
	end
	local without = measuredWith(others)
	local ticked = {}
	for index, box in ipairs(TICKED) do ticked[index] = { name = box.name, label = box.label, on = config[box.name] == true } end
	local result = { set = current.set, now = stats(state.now), after = stats(current), per = { now = perOf(state.now), after = perOf(current) }, prefix = prefixOf(skill), enemy = config.enemyIsBoss, enemies = ENEMIES, ticked = ticked, total = change(current, state.now), act = state.act, counted = state.counted, changes = {}, added = {}, removed = {}, short = shortages(current, state.now), missing = current.skillIsMissing or nil, minion = isOfMinion(current) or nil, sets = tab:GetWeaponSetCount() }
	for index, done in ipairs(state.done) do
		local entry = { kind = done.kind, name = done.name, error = done.error, slot = done.slot and done.slot.slotName }
		local rest = without[index]
		if done.group then
			local before = gems.swapped(done.group, done.put, done.out)
			rest = withGems(done.group, before)
			entry.instead, entry.skill = done.put and done.out and data.gems[done.out].name, done.group.displayLabel
			entry.waits = swapWaits(done.group, done.group.gemList, before)
			-- The approved page still reads this one.
			entry.lost = done.out and waitsFor(data.gems[done.out], done.group, before, done.put and gems.swapped(done.group, done.put, nil) or done.group.gemList)
		elseif done.level then
			entry.instead, entry.level = done.instead, done.level
		elseif done.slot then
			entry.points = done.added and #done.added > 0 and #done.added or nil
			entry.unread = unreadIn(worn(done.slot))
			entry.old, entry.stops, entry.loses = nameOf(done.old), done.stops, wear.loses(done.old, worn(done.slot))
		elseif done.added then
			local added, addedSet, attributes = ids(done.added)
			local removed, removedSet = ids(done.removed)
			entry.points, entry.attributes, entry.colour = #added - #removed, attributes, done.colour
			entry.added, entry.removed = added, removed
			if not rest and #added + #removed > 0 then
				rest = calculate({ addNodes = removedSet, removeNodes = addedSet })
			end
		end
		if rest then entry.worth, entry.without, entry.per = change(current, rest), stats(rest), perOf(rest) end
		result.changes[index] = entry
	end
	result.groups = {}
	for index, group in ipairs(build.skillsTab.socketGroupList) do
		local supports = {}
		for position, entry in ipairs(gems.supports(group)) do supports[position] = { id = entry.gemId, name = entry.nameSpec } end
		local hits = false
		for _, active in ipairs(group.displaySkillList or {}) do hits = hits or gems.canHit(active) end
		local name, gem = group.displayLabel or "", group.gemList[1]
		result.groups[index] = { name = name, supports = supports, hits = hits, level = gem and gem.level, new = not startGroups[name] or nil, spare = findSkill(name) ~= index or nil }
	end
	result.parts = partsWithDamage()
	-- Measuring every part takes long, and until then the page names the main one from here.
	local _, group = findSkill(skill)
	local part = partOf(skill)
	local chosen = group and gems.chosenPart(group)
	if chosen and not current.skillIsMissing then result.main = namedPart(skill, part, chosen.name, current) end
	local start = toSet(startTree.hashList)
	result.colours, result.points, result.sockets = {}, points.count(), {}
	for id, node in pairs(spec.allocNodes) do
		if not start[id] then result.added[#result.added + 1] = id end
		if not start[id] and (node.allocMode or 0) > 0 then result.colours[tostring(id)] = node.allocMode end
		local slot = tab.sockets[id]
		if slot then result.sockets[#result.sockets + 1] = { slot = slot.slotName, id = id, item = nameOf(worn(slot)), on = worn(slot) and worn(slot).baseName } end
	end
	table.sort(result.sockets, function(a, b) return a.id < b.id end)
	result.caps = {}
	for _, kind in ipairs({ "Fire", "Cold", "Lightning", "Chaos" }) do result.caps[kind .. "Resist"] = current[kind .. "Resist"] + current["Missing" .. kind .. "Resist"] end
	result.actGuess = ACT_GUESS
	result.charms = current.mods:Sum("BASE", nil, "CharmLimit")
	for id in pairs(start) do
		if not spec.allocNodes[id] then result.removed[#result.removed + 1] = id end
	end
	return result
end

-- Every part of every skill with its numbers, under the names that differ for it. Each is measured as the main skill, with
-- the same tests.
function OPS.numbers()
	local found = {}
	for index, group in ipairs(build.skillsTab.socketGroupList) do
		-- PoB2 names a group after every skill in it, like "Spellslinger, Skyfall". The page knows it by the first.
		local name = group.displayLabel and group.displayLabel:match("^[^,]+")
		local parts = gems.partsOf(group)
		if name and parts[1] and findSkill(name) == index then
			local before, ofSkill = partOf(name), {}
			for place = 1, #parts do
				gems.choosePart(group, place)
				local output = calculate({ mainSocketGroup = index })
				local part = numbering.at(name, group, place)
				local prefix, now = name .. "|" .. part .. "|", {}
				for id, value in pairs(numbers.read(output, prefix, damageOf(output), damageFrom(output))) do
					if id:find("|", 1, true) then now[id] = value end
				end
				local entry, shown = namedPart(name, part, parts[place].name, output)
				entry.now, entry.shown = now, shown
				ofSkill[#ofSkill + 1] = entry
			end
			numbering.choose(name, group, before)
			table.sort(ofSkill, function(a, b) return a.part < b.part end)
			for _, entry in ipairs(ofSkill) do found[#found + 1] = entry end
		end
	end
	return { skills = found, you = numbers.sidebar(calculate({}), nil, {}) }
end

local function whatIfTaken(node, path, colour, option)
	return points.as(node, path, colour, option, function(set) return calculate({ addNodes = set }) end)
end

-- What taking this node and the way to it gives, or what giving it back costs.
local function worthOfNode(node, colour)
	if node.alloc then
		local _, set = ids(node.depends)
		local output = calculate({ removeNodes = set })
		return { points = -#node.depends, diff = moved(output, current), shown = shownOf(output, current), short = shortages(output, current) }
	end
	local path = points.path(node, colour)
	if not path then return { blocked = true } end
	local _, _, attributes = ids(path)
	local output = whatIfTaken(node, path, colour)
	return { points = #path, attributes = attributes, diff = moved(output, current), shown = shownOf(output, current), short = shortages(output, current), unread = points.unread(node) }
end

function OPS.node(request)
	local node = spec.nodes[request.id]
	return node and worthOfNode(node, request.colour) or {}
end

-- The same for a list of nodes.
function OPS.nodes(request)
	local found = {}
	for _, id in ipairs(request.ids) do
		local node = spec.nodes[id]
		if node then
			local entry = worthOfNode(node, request.colour)
			entry.id = id
			found[#found + 1] = entry
		end
	end
	return { nodes = found }
end

local function toNodes(list)
	local set = {}
	for _, node in ipairs(list) do set[node] = true end
	return set
end

-- The nodes that were taken to test this one, or nil when it's yours.
local function wayOfTest(node)
	for _, done in ipairs(state.done) do
		for _, added in ipairs(done.added or {}) do
			if added == node then return done.added end
		end
	end
end

-- Every node of your ascendancy you don't have, one line per option you can choose.
function OPS.ascendancy()
	local found = {}
	for _, node in pairs(spec.nodes) do
		local options, chosen = points.options(node), points.chosen(node)
		local path = points.isOwnAscendancy(node) and (node.alloc and (#options > 0 and {}) or not node.alloc and points.path(node))
		-- Another option on a node you are testing takes the place of the first one, with the way to it.
		local way, before = path and node.alloc and wayOfTest(node) or path, current
		if way ~= path then before = calculate({ removeNodes = toNodes(way) }) end
		for index = 1, path and math.max(1, #options) or 0 do
			local option = options[index]
			if not node.alloc or option.id ~= chosen then
				local output = whatIfTaken(node, path, nil, option and option.id)
				found[#found + 1] = { id = node.id, name = spec.tree.nodes[node.id].dn or node.dn, option = option and option.id, choice = option and option.name, text = option and option.text or node.sd, small = node.type == "Normal" or nil, points = #way, worth = change(output, before), diff = moved(output, before), shown = shownOf(output, before) }
			end
		end
	end
	return { near = found }
end

-- The way to a jewel socket you don't have yet.
local function wayTo(slot)
	local node = slot.nodeId and spec.nodes[slot.nodeId]
	if not node or node.alloc then return {} end
	state.ways[node.id] = state.ways[node.id] or { path = points.path(node) }
	return state.ways[node.id].path
end

local function inSlot(slot, item)
	if item and (rewritesNodes(item) or rewritesNodes(worn(slot))) then
		local changes = { unpack(state.request.changes or {}) }
		changes[#changes + 1] = { kind = "item", slot = slot.slotName, text = item:BuildRaw() }
		return measuredWith({ changes })[1]
	end
	if wear.needsItOn(slot, item) then return wear.with(slot, item, measureApart) end
	local way, set = ids(wayTo(slot))
	return calculate({ repSlotName = slot.slotName, repItem = item, addNodes = way[1] and set or nil })
end

-- The sockets a jewel fits in that you can reach with that many points, and the one that was asked for.
local REACH = 8
local function socketsFor(item, chosen)
	local slots = {}
	for id, slot in pairs(tab.sockets) do
		local node = spec.nodes[id]
		if node and not node.alloc and tree.isPlain(node) and tab:IsItemValidForSlot(item, slot.slotName) then
			local way = wayTo(slot)
			if way and (#way <= REACH or slot.slotName == chosen) then slots[#slots + 1] = slot end
		end
	end
	return slots
end

-- The item, the slots it fits, and the slot where it does most.
local function place(request)
	local raw = source(request)
	if not raw then return nil, "PoB2 can't read that. Copy an item in the game with Ctrl+C." end
	local item, best = edit(raw, toSet(request.off), request.add or {}), nil
	local slots = request.slot and item.type ~= "Jewel" and { tab.slots[request.slot] } or slotsFor(item)
	if request.slot and slots[1] and not wear.fits(slots[1], item) then return nil, noRoom(slots[1]) end
	if item.type == "Jewel" then
		for _, slot in ipairs(socketsFor(item, request.slot)) do slots[#slots + 1] = slot end
		if #slots == 0 then return nil, "There is no jewel socket within " .. REACH .. " points." end
	end
	if #slots == 0 then return nil, "You can't use " .. nameOf(item) .. ": it doesn't fit a slot you have." end
	for _, slot in ipairs(slots) do
		local output = inSlot(slot, item)
		local score = math.max(damageOf(output), 1) * output.TotalEHP
		if slot.slotName == request.slot then score = math.huge end
		if not best or score > best.score then
			best = { slot = slot, output = output, score = score }
		end
	end
	best.raw, best.item, best.slots = raw, item, slots
	return best
end

-- What each line adds to the item. A line that is switched off shows what it would add.
local function worthOfLines(raw, off, add, slot, total)
	local lines = listLines(read(raw))
	for index, line in ipairs(lines) do
		local other = inSlot(slot, edit(raw, with(off, index, not off[index] or nil), add))
		line.off = off[index] or false
		line.worth = line.off and change(other, total) or change(total, other)
		line.diff = line.off and moved(other, total) or moved(total, other)
		line.shown = line.off and shownOf(other, total) or shownOf(total, other)
		line.needed = not line.off and shortages(other, total) or {}
		line.kind, line.index = nil, nil
	end
	local all = listLines(edit(raw, off, add))
	for index, text in ipairs(add) do
		local kept = {}
		for position, other in ipairs(add) do
			if position ~= index then kept[#kept + 1] = other end
		end
		local line = all[#all - #add + index]
		local other = inSlot(slot, edit(raw, off, kept))
		lines[#lines + 1] = { text = text, added = index, off = false, worth = change(total, other), diff = moved(total, other), shown = shownOf(total, other), needed = {}, unread = not line or line.unread }
	end
	return lines
end

-- What each item you have on gives: everything as it is against the slot left empty. The weapons of a set that isn't out are
-- listed with that set.
function OPS.worn(request)
	local found, out = {}, tab.activeItemSet.weaponSet
	for position, slot in ipairs(tab.orderedSlots) do
		local item = (slot.weaponSet or out) == out and worn(slot)
		if position % request.parts == request.part and item and item.type ~= "Flask" and item.type ~= "Charm" and isAvailable(slot) and not slot.inactive then
			local without = inSlot(slot, nil)
			found[#found + 1] = { slot = slot.slotName, name = nameOf(item), on = item.baseName, rarity = item.rarity:lower(), diff = moved(current, without), shown = shownOf(current, without), needed = shortages(without, current), loses = wear.loses(item, nil), unread = unreadIn(item), changesNodes = rewritesNodes(item) or nil }
		end
	end
	return { worn = found }
end

function OPS.item(request)
	local best, problem = place(request)
	if not best then return { error = problem } end
	local item, there = best.item, worn(best.slot)
	local choices = {}
	for index, slot in ipairs(best.slots) do
		local output = inSlot(slot, item)
		choices[index] = { slot = slot.slotName, points = slot.nodeId and #wayTo(slot) or nil, worn = nameOf(worn(slot)), worth = change(output, current), diff = moved(output, current), shown = shownOf(output, current) }
	end
	local level = item.requirements and item.requirements.level or 0
	return {
		name = nameOf(item), base = item.title and item.baseName, on = item.baseName, rarity = item.rarity, type = item.type, level = level, tooHigh = level > build.characterLevel,
		slot = best.slot.slotName, stops = wear.stops(best.slot, item), points = best.slot.nodeId and #wayTo(best.slot) or nil, stats = stats(best.output), instead = nameOf(there), worth = change(best.output, current), diff = moved(best.output, current), shown = shownOf(best.output, current), short = shortages(best.output, current), choices = choices,
		sockets = item.itemSocketCount or 0, lines = worthOfLines(best.raw, toSet(request.off), request.add or {}, best.slot, best.output),
	}
end

local RANGE = "%((%-?[%d%.]+)%-(%-?[%d%.]+)%)"
local function shape(text)
	return (text:gsub("%(?[%d%.]+%-?[%d%.]*%)?", "#"))
end

-- Whether a dropped item can have this stat. PoB2 also tags items with the Genesis Tree, whose stats only come from that tree.
local function canRoll(item, mod)
	for index, key in ipairs(mod.weightKey) do
		if item.base.tags[key] and not key:find("^genesis_tree") then
			return mod.weightVal[index] > 0
		end
	end
	return false
end

-- The lowest and the highest tier of every stat that can roll on an item at its item level, and that you can wear.
local function rolls(item)
	local found = {}
	for _, mod in pairs(item.affixes or {}) do
		local isReached = math.floor(mod.level * 0.8) <= build.characterLevel and mod.level <= (item.itemLevel or math.huge)
		if (mod.type == "Prefix" or mod.type == "Suffix") and isReached and canRoll(item, mod) then
			local key = mod.type .. shape(table.concat(mod, "\n"))
			local tiers = found[key] or { low = mod, high = mod }
			if mod.level < tiers.low.level then tiers.low = mod end
			if mod.level > tiers.high.level then tiers.high = mod end
			found[key] = tiers
		end
	end
	return found
end

-- The lines of a stat with every number at one end of its range: 1 the lowest, 2 the highest.
local function linesOf(mod, side)
	local lines = {}
	for index, text in ipairs(mod) do lines[index] = (text:gsub(RANGE, "%" .. side)) end
	return lines
end

-- A stat as the game writes it, from its weakest roll to its strongest: "+(6-30)% to Fire Resistance".
local function span(tiers)
	local lines, low = {}, linesOf(tiers.low, 1)
	for index, text in ipairs(linesOf(tiers.high, 2)) do
		local weakest = low[index]:gmatch("[%d%.]+")
		lines[index] = text:gsub("[%d%.]+", function(most)
			local least = weakest()
			return least == most and most or "(" .. least .. "-" .. most .. ")"
		end)
	end
	return table.concat(lines, ", ")
end

-- What could go in a slot: every charm or flask base at your level, or every stat a new jewel can have.
-- A jewel counts with the way to its socket, like when you put it there. alone is what its stat gives in an empty one.
function OPS.bases(request)
	local slot = tab.slots[request.slot]
	local type = slot.nodeId and "Jewel" or request.slot:match("^%a+")
	local blanks, found, seen = bases.blank(type, ({ ["Flask 1"] = "Life", ["Flask 2"] = "Mana" })[request.slot]), {}, {}
	for _, blank in ipairs(blanks) do
		local item = read(blank.raw)
		if type ~= "Jewel" then
			local output = inSlot(slot, item)
			found[#found + 1] = { name = blank.name, raw = blank.raw, level = blank.level, text = blank.text, when = blank.when, worth = change(output, current), diff = moved(output, current), shown = shownOf(output, current), stats = stats(output) }
		else
			local empty = inSlot(slot, nil)
			for key, tiers in pairs(rolls(item)) do
				local mod = tiers.high
				if seen[key] then
					seen[key].on[#seen[key].on + 1] = blank.name
				else
					local low = linesOf(mod, 1)
					local output = inSlot(slot, edit(blank.raw, {}, low))
					seen[key] = { name = table.concat(mod, ", "), raw = blank.raw, add = low, level = mod.level, kind = mod.type, on = { blank.name }, worth = change(output, current), diff = moved(output, current), shown = shownOf(output, current), alone = moved(output, empty) }
					found[#found + 1] = seen[key]
				end
			end
		end
	end
	return { bases = found, slot = request.slot, points = slot.nodeId and #wayTo(slot) or nil }
end

-- How many prefixes, and how many suffixes, an item has room for.
local PLACES = { Jewel = 2, Flask = 1, Charm = 1 }
local function placesOn(item)
	local places = {}
	for _, kind in ipairs({ "Prefix", "Suffix" }) do
		places[kind] = PLACES[item.type] or 3
		for _, line in ipairs(listLines(item)) do
			places[kind] = math.max(0, places[kind] + (tonumber(line.text:match("([+-]%d+) " .. kind .. " Modifiers? allowed")) or 0))
		end
	end
	return places
end

-- The stats an item has that aren't its base's, and whether each is a prefix or a suffix, as far as its words say.
local function heldBy(item)
	local kinds, others, held = {}, {}, {}
	-- The same words can be a prefix that drops and a suffix that only crafting gives.
	for _, mod in pairs(item.affixes or {}) do
		for _, text in ipairs(mod) do (canRoll(item, mod) and kinds or others)[shape(text)] = mod.type end
	end
	for position, line in ipairs(listLines(item)) do
		if line.kind == "explicitModLines" then held[#held + 1] = { at = position, text = line.text, kind = kinds[shape(line.text)] or others[shape(line.text)] } end
	end
	return held
end

-- What each stat an item can roll gives, from its weakest roll to its strongest. One the item has already takes its place,
-- one its base has comes on top. idle are the ones that change nothing. bare is the item as it is against what you wear.
function OPS.rolls(request)
	local place, problem = place(request)
	if not place then return { error = problem } end
	local item, slot, total = place.item, place.slot, place.output
	local held, stats, keys, found, idle = heldBy(item), rolls(item), {}, {}, {}
	for key in pairs(stats) do keys[#keys + 1] = key end
	table.sort(keys)
	for position, key in ipairs(keys) do
		if not request.parts or position % request.parts == request.part then
			local tiers, off = stats[key], {}
			local low, high = linesOf(tiers.low, 1), linesOf(tiers.high, 2)
			for _, text in ipairs(high) do
				for _, line in ipairs(held) do
					if shape(line.text) == shape(text) then off[#off + 1] = line.at end
				end
			end
			local strongest = inSlot(slot, edit(place.raw, toSet(off), high))
			local diff = moved(strongest, total)
			local stat = { id = key, text = span(tiers), kind = tiers.high.type }
			if next(diff) then
				stat.off, stat.low, stat.high, stat.diff, stat.shown = off, low, high, diff, shownOf(strongest, total)
				stat.weakest = moved(inSlot(slot, edit(place.raw, toSet(off), low)), total)
				found[#found + 1] = stat
			else
				idle[#idle + 1] = stat
			end
		end
	end
	return {
		rolls = found, idle = idle, held = held, places = placesOn(item), itemLevel = item.itemLevel, corrupted = item.corrupted or false,
		instead = nameOf(worn(slot)), bare = moved(total, current), short = shortages(total, current),
	}
end

-- The bases you can wear in a slot, to roll on. The ones for the highest level come first.
function OPS.blanks(request)
	local slot, found = tab.slots[request.slot], {}
	for _, base in pairs(data.itemBases) do
		local level = base.req and base.req.level or 0
		if not base.hidden and not base.tags.not_for_sale and level <= build.characterLevel then
			local raw = bases.white(base)
			local item = read(raw)
			if item and tab:IsItemValidForSlot(item, request.slot) and wear.fits(slot, item) then found[#found + 1] = { name = base.name, raw = raw, level = level, text = base.implicit } end
		end
	end
	table.sort(found, function(a, b)
		if a.level ~= b.level then return a.level > b.level end
		return a.name < b.name
	end)
	return { blanks = found }
end

-- What each support on a skill gives now: the difference without it.
function OPS.sockets(request)
	local _, group = findSkill(request.on)
	if not group then return { error = "You don't have " .. request.on .. "." } end
	local found = {}
	for index, entry in ipairs(gems.supports(group)) do
		local without = gems.swapped(group, entry.gemId, nil)
		local rest = withGems(group, without)
		found[index] = { id = entry.gemId, name = entry.nameSpec, tier = entry.gemData.Tier, lineage = entry.gemData.grantedEffect.isLineage or nil, lines = gems.lines(entry.gemData), unread = gems.unread(entry.gemData), worth = change(current, rest), diff = moved(current, rest), shown = shownOf(current, rest) }
		found[index].waits = waitsFor(entry.gemData, group, group.gemList, without)
	end
	return { sockets = found }
end

-- Every support that fits a skill, put in the place of request.out, or in an empty socket without it. All, or one part of them.
function OPS.supports(request)
	local _, group = findSkill(request.on)
	if not group then return { error = "You don't have " .. request.on .. "." } end
	local on, found, without = gems.supports(group), {}, gems.swapped(group, request.out, nil)
	local rest = withGems(group, without)
	local fitting = gems.fitting(group)
	for position = (request.part or 0) + 1, #fitting, request.parts or 1 do
		local gem = fitting[position]
		local entry = { id = gem.id, name = gem.name, tier = gem.Tier, lineage = gem.grantedEffect.isLineage or nil, colour = gem.grantedEffect.color, lines = gems.lines(gem), unread = gems.unread(gem), when = situationsOn(gem) }
		for _, other in ipairs(on) do
			if other.gemId == gem.id then entry.on = true end
			if other.gemId ~= request.out and gems.sameFamily(other.gemData, gem) then entry.clash = other.gemData.name end
		end
		local list = request.out == gem.id and group.gemList or gems.swapped(group, request.out, gem.id)
		if not entry.clash then
			local output = withGems(group, list)
			entry.worth, entry.diff, entry.damage = change(output, current), moved(output, current), damageOf(output)
			entry.shown, entry.short = shownOf(output, current), shortages(output, current)
			entry.alone, entry.gives = change(output, rest), moved(output, rest)
			entry.waits = waitsFor(gem, group, list, without, entry.alone)
			if entry.waits and request.out and request.out ~= gem.id then
				local names, gives = {}, {}
				for index, gain in ipairs(entry.waits) do names[index], gives[gain.name] = gain.name, gain.damage end
				entry.waits = gainsIn(names, group, list, group.gemList)
				for _, gain in ipairs(entry.waits) do gain.gives = gives[gain.name] end
			end
		end
		found[#found + 1] = entry
	end
	return { supports = found, damage = damageOf(current) }
end

-- Whether two sets hold the same supports, give or take their tier.
local function isAlike(set, other)
	for _, gem in ipairs(set) do
		local has = false
		for _, there in ipairs(other) do has = has or there == gem or gems.sameFamily(there, gem) end
		if not has then return false end
	end
	return #set == #other
end

-- The strongest sets for a skill. In parts the page gets one answer per size, and only the last one has the sets.
function OPS.best(request)
	local _, group = findSkill(request.on)
	local bare, size = {}, request.part and request.part + 1 or request.size
	for _, entry in ipairs(group.gemList) do
		if not gems.isSupport(entry) then bare[#bare + 1] = entry end
	end
	local function listOf(set)
		local list = {}
		for index, entry in ipairs(bare) do list[index] = entry end
		for _, gem in ipairs(set) do list[#list + 1] = gems.instance(gem) end
		return list
	end
	-- By the number the list is sorted by, or else the damage of the part measured.
	local function score(set)
		local output = withGems(group, listOf(set))
		return request.by and numbers.worth(stats(output), request.by) or damageOf(output), output
	end
	local key = dkjson.encode({ state.key, request.on, request.tier, request.lineage or false, request.by or false })
	-- The ones you have can always be in it, also a Lineage one.
	local sets, pool = strongest(key, group, size, score, function(gem)
		return gems.holds(group.gemList, gem.id) or (request.lineage or not gem.grantedEffect.isLineage) and (gem.Tier or 0) <= request.tier
	end)
	if size < request.size then return { size = size } end
	local found, shown = {}, {}
	for _, set in ipairs(sets) do
		local double = #found == 3 or not set.output
		for _, other in ipairs(shown) do double = double or isAlike(set.gems, other) end
		if not double then
			shown[#shown + 1] = set.gems
			local names = {}
			for position, gem in ipairs(set.gems) do names[position] = { id = gem.id, name = gem.name, tier = gem.Tier } end
			found[#found + 1] = { gems = names, worth = change(set.output, current), diff = moved(set.output, current), shown = shownOf(set.output, current), short = shortages(set.output, current), damage = damageOf(set.output), waits = swapWaits(group, listOf(set.gems), group.gemList) }
		end
	end
	return { best = found, pool = pool }
end

-- Every skill you don't have and could use at your level: instead of request.on with the supports it can take over, or next to yours.
-- The stats are about the main skill, so a skill that takes its place is measured itself.
function OPS.others(request)
	local index, old
	if request.on then
		index, old = findSkill(request.on)
		if not old then return { error = "You don't have " .. request.on .. " any more." } end
	end
	local isMain, wanted = old and index == findSkill() or false, {}
	for position, gem in ipairs(gems.skills()) do
		if position % request.parts == request.part and not findSkill(gem.name) then wanted[#wanted + 1] = gem end
	end
	local function about(gem, more)
		more.id, more.name, more.level, more.tags, more.kind, more.text = gem.id, gem.name, gems.levelFor(gem.grantedEffect, gem.naturalMaxLevel, build.characterLevel), gem.tagString, gem.gemType, gem.grantedEffect.description
		more.weapons = gem.weaponRequirements
		return more
	end
	local putBack = skills.replace(old)
	local bare = not isMain and calculate({})
	putBack()
	local function isWorth(place)
		if not isMain then return numbers.isMoreThanNeeds(moved(calculate({}), bare)) end
		return inAnySet(function()
			local output = calculate({ mainSocketGroup = place })
			return damageOf(output) > 0
		end)
	end
	local found, rest = skills.each(wanted, old, isWorth, function(gem, level, place)
		local itself = calculate({ mainSocketGroup = place })
		local output = isMain and itself or calculate({})
		-- Instead of the main skill, the numbers are about the new one, as in the table once you test it.
		local main = skill
		if isMain then skill = gem.name end
		-- In the place of the main skill, PoB2 counts everything with the weapon set the new one is on.
		local group = isMain and build.skillsTab.socketGroupList[place]
		local set = group and build.skillsTab:GetSocketGroupWeaponSet(group) or nil
		local after = stats(output)
		local diff = numbers.moved(after, stats(current))
		if isMain then
			-- A number the new skill has none of, like the average hit of a trap, is no loss, as in the table once you test it.
			-- Nor is one hit a difference from what the old one does a second.
			local prefix = prefixOf(skill)
			for id in pairs(diff) do
				if after[id] == nil and id:sub(1, #prefix) == prefix then diff[id] = nil end
			end
			if perOf(itself) ~= perOf(current) then diff[prefix .. "damage"] = nil end
		end
		local ok, result = pcall(about, gem, { damage = ownDamage(itself), per = perOf(itself), minion = minionDamage(itself), diff = diff, shown = shownOf(output, current), short = shortages(output, current), set = set })
		skill = main
		if not ok then error(result, 0) end
		return result
	end)
	for index, gem in ipairs(rest) do rest[index] = about(gem, {}) end
	return { skills = found, rest = rest }
end

-- Every unique that fits a slot, with its rolls in the middle.
function OPS.uniques(request)
	local slot, found = tab.slots[request.slot], {}
	for position, unique in ipairs(bases.uniques(slot.slotName)) do
		local item, ok, output = position % request.parts == request.part and read(unique.raw), false, nil
		if item then ok, output = pcall(inSlot, slot, item) end
		if ok then
			local lines, unread = {}, {}
			for index, line in ipairs(listLines(item)) do
				lines[index] = line.text
				if line.unread then unread[#unread + 1] = line.text end
			end
			found[#found + 1] = {
				name = item.title, base = item.baseName, raw = unique.raw, lines = lines, unread = unread, version = unique.version, level = unique.level, tooHigh = unique.level > build.characterLevel,
				diff = moved(output, current), shown = shownOf(output, current), worth = change(output, current), short = shortages(output, current), stops = wear.stops(slot, item),
			}
		end
	end
	local other = wear.mainHand(slot)
	return { uniques = found, loses = wear.loses(worn(slot)), next = other and nameOf(worn(other)) }
end

-- Every skill you could use at your level, without supports, next to your own skill without supports.
function OPS.skills(request)
	local list, index, own = build.skillsTab.socketGroupList, findSkill(request.on)
	local bare = {}
	for _, entry in ipairs(own.gemList) do
		if not gems.isSupport(entry) then bare[#bare + 1] = entry end
	end
	local function about(output)
		return { damage = ownDamage(output), hit = output.AverageDamage, all = output.CombinedDPS, minion = output.Minion and output.Minion.CombinedDPS, speed = output.Speed, cooldown = output.Cooldown, mana = output.ManaCost, life = output.LifeCost, spirit = output.SpiritReserved }
	end
	local result = { own = about(gems.with(own, bare, function() return calculate({}) end)), skills = {} }
	for position, gem in ipairs(gems.skills()) do
		if position % request.parts == request.part then
			local level = gems.levelFor(gem.grantedEffect, gem.naturalMaxLevel, build.characterLevel)
			local group = { label = "", enabled = true, gemList = { gems.instance(gem, level) } }
			list[#list + 1] = group
			build.skillsTab:ProcessSocketGroup(group)
			local ok, output = pcall(calculate, { mainSocketGroup = #list })
			list[#list] = nil
			local entry = ok and about(output) or { failed = tostring(output) }
			entry.id, entry.name, entry.level, entry.tags, entry.kind, entry.text = gem.id, gem.name, level, gem.tagString, gem.gemType, gem.grantedEffect.description
			entry.weapons = gem.weaponRequirements
			result.skills[#result.skills + 1] = entry
		end
	end
	return result
end

-- These are about the character as it is, so nothing has to be put on or measured first.
local shown = own("shown")({ worn = worn, nameOf = nameOf, listLines = listLines }, gems, numbering, findSkill)
-- The character comes with the name, section and way of writing of every number PoB2 shows, so the page can name the
-- first numbers it gets, and with the boxes its settings tick, so the page can start without them.
local character = shown.me
function shown.me()
	local answer = character()
	answer.numbers = numbers.catalogue()
	answer.ticked = {}
	for index, box in ipairs(TICKED) do answer.ticked[index] = box.name end
	return answer
end

lib.answer({ ready = true })
for line in io.stdin:lines() do
	local request = dkjson.decode(line)
	local started = os.clock()
	local ok, result = pcall(function()
		if shown[request.op] then
			reset()
			state = nil
			return shown[request.op]()
		end
		enter(request)
		return OPS[request.op](request)
	end)
	if isStopped then
		state, isStopped = nil, false
		result = { stopped = true }
	elseif not ok then
		state = nil
		result = { error = type(result) == "table" and result.said or "PoB2 stopped on this: " .. tostring(result) }
	end
	result.seconds = os.clock() - started
	lib.answer(result)
end
