-- Every number PoB2 shows for a build, with PoB2's own names: the rows of its Calcs tab and its sidebar. A number of a skill
-- is written "skill|part|key", a number of the character just "key".
local numbers = {}

local display = LoadModule("Modules/BuildDisplayStats")

-- PoB2's words without its colour codes and the colon after a label.
function numbers.plain(text)
	local clean = text:gsub("%^x%x%x%x%x%x%x", ""):gsub("%^%d", ""):gsub(":%s*$", "")
	return clean
end
local plain = numbers.plain

local writeOut = dofile(os.getenv("POE2_LUA") .. "/wording.lua")
local function named(text) return writeOut(plain(text)) end

local names, order = {}, {}
local function add(key, about)
	if not names[key] then
		about.labels = {}
		names[key] = about
		order[#order + 1] = key
	end
	return names[key]
end
local POOLS = { ES = "energy shield", Ward = "runic ward" }

-- The name of a row of the sidebar. PoB2 calls a share of a pool, like a cost in % of mana, by the name of the number itself.
local function labelOf(entry)
	local pool = entry.stat:match("^(%a-)UnreservedPercent$") or entry.stat:match("^(%a-)Percent.*Cost$")
	return pool and entry.label .. " as % of " .. (POOLS[pool] or pool:lower()) or entry.label
end

-- A name can depend on the skill, like Cast Rate for a spell and Attack Rate for an attack.
local function label(about, entry)
	about.labels[#about.labels + 1] = { text = named(entry.label), flag = entry.flag, notFlag = entry.notFlag }
end

-- Ours, first in its group: what a skill does, as the page counts it.
label(add("damage", { section = "Skill Hit Damage", of = "skill", digits = 0, better = "up", derived = true }), { label = "Damage" })

-- The colours of the sidebar that name an element.
local TONES = { [colorCodes.FIRE] = "fire", [colorCodes.COLD] = "cold", [colorCodes.LIGHTNING] = "lightning", [colorCodes.CHAOS] = "chaos" }

-- PoB2 writes a chance to block with three.
local MOST_DIGITS = 2

-- The sidebar is what PoB2 compares items and nodes with, and the only place that says which way is better. Its numbers
-- are the ones a change shows first. Its first block, up to the first empty row, is about the skill.
for _, list in ipairs({ display.displayStats, display.minionDisplayStats }) do
	local of = "skill"
	for _, entry in ipairs(list) do
		if not entry.stat and not entry.label and list == display.displayStats then of = "you" end
		if entry.stat and entry.label and not entry.childStat and not entry.labelStat then
			local digits, unit = (entry.fmt or "d"):match("^%+?%.?(%d*)[df](.*)$")
			unit = (unit or ""):gsub("%%%%", "%%")
			local about = add(entry.stat, { of = entry.stat:find("UsingSkill") and "skill" or of, digits = math.min(MOST_DIGITS, tonumber(digits) or 0), unit = unit ~= "" and unit or nil, scale = entry.pc and "pc" or entry.mod and "mod" or nil })
			about.better, about.sidebar = about.better or (entry.lowerIsBetter and "down" or "up"), true
			about.tone = about.tone or TONES[entry.color or ""]
			label(about, { label = labelOf(entry), flag = entry.flag, notFlag = entry.notFlag })
		end
	end
end

-- A row of the Calcs tab can show several numbers, like life regen and its share of life. The first is what it is about.
local function fromRow(row, cell, section, column)
	local digits, key, unit = cell.format:match("{(%d+):output:([%w_]+)}([%%sm]?)")
	if not key then return end
	-- "x 0.7000" is a factor, which reads as a share: 70%, and -30% for a change. Presence Mod is one without its x.
	local isFactor = cell.format:find("^x {") ~= nil or unit == "" and key:find("Mod$") ~= nil
	local about = add(key, {
		digits = isFactor and math.min(1, math.max(0, tonumber(digits) - 2)) or tonumber(digits),
		unit = isFactor and "%" or unit ~= "" and unit or nil,
		scale = isFactor and "pc" or nil,
	})
	about.section = about.section or section.label
	-- The Calcs tab knows whether it is about the skill or about you.
	about.of = section.of
	label(about, { label = column and named(row.label) .. ", " .. column or row.label, flag = row.flag, notFlag = row.notFlag })
end

local function cellsOf(row)
	local count = 0
	for _, cell in ipairs(row) do
		if type(cell) == "table" and type(cell.format) == "string" then count = count + 1 end
	end
	return count
end

-- The heads over the columns, like Physical and Fire, stand in the first part of a block and go for the parts under it.
-- A row with a single number spans them.
for _, block in ipairs(LoadModule("Modules/CalcSections")) do
	local of, heads = block[4] == colorCodes.OFFENCE and "skill" or "you", nil
	for _, part in ipairs(block[5]) do
		local section = { label = named(part.label or ""), of = of }
		for _, row in ipairs(part.data or {}) do
			if type(row) == "table" and type(row.label) == "string" then
				local isSpread = cellsOf(row) > 1
				for index, cell in ipairs(row) do
					if type(cell) == "table" and type(cell.format) == "string" then fromRow(row, cell, section, isSpread and heads and heads[index]) end
				end
			elseif type(row) == "table" and type(row[1]) == "table" and type(row[1].format) == "string" then
				heads = {}
				for index, cell in ipairs(row) do heads[index] = named(cell.format) end
			end
		end
	end
end

-- A share of a pool sits with the number it is a share of. Unreserved spirit in % is that amount of the pool.
for _, key in ipairs(order) do
	local twin = names[(key:gsub("Percent", ""))]
	if not names[key].section and twin and twin ~= names[key] then names[key].section = twin.section end
	local pool = key:match("^(%a-)UnreservedPercent$")
	if pool and twin and names[pool] then names[key].share = { of = (key:gsub("Percent", "")), pool = pool } end
end

-- Ours. A buildup bar fills with each hit; a monster's bar holds for 8 seconds before it drains (Data/Misc.lua).
local BARS = { { "Pin", "Pin" }, { "HeavyStun", "Heavy stun" }, { "Freeze", "Freeze" }, { "Electrocute", "Electrocute" } }
-- Seconds. A bar that takes longer to fill, or a seal longer to come, before and after a change, says nothing about a fight.
local BAR_REACH = 60
-- Seconds. What a bar that never fills counts as in a change, so one that stops or starts filling is a difference.
local FOREVER = 1e9
for _, bar in ipairs(BARS) do
	-- Without buildup the bar never fills, which is no time to compare with: never is set.
	local about = add(bar[1] .. "BarTime", { section = "Non-Damaging Ailments", of = "skill", digits = 2, unit = "s", better = "down", derived = true, never = true, reach = BAR_REACH, forever = FOREVER, bar = bar[2] })
	label(about, { label = bar[2] .. " bar fills in" })
end
-- Seals come only with a support like Unleash. Without one no seal comes, which is no time to compare with, as for a bar.
for _, key in ipairs({ "SealCooldown", "TimeMaxSeals" }) do names[key].never, names[key].reach = true, BAR_REACH end
-- What a flask gives back, worked out in flasks.lua the way PoB2's item card does.
for _, kind in ipairs({ "Life", "Mana" }) do
	local function flask(key, name, about)
		about.section, about.of, about.derived = "Flasks", "you", true
		label(add(kind .. "Flask" .. key, about), { label = kind .. " flask " .. name })
	end
	flask("", "recovery", { digits = 0, better = "up" })
	flask("Time", "time", { digits = 1, unit = "s", better = "down" })
	flask("Uses", "uses", { digits = 0, better = "up" })
end

local function isNumber(value) return type(value) == "number" and value == value and math.abs(value) < 1e12 end

-- The numbers that are worked out from PoB2's.
local function derived(output, damage)
	local found = { damage = damage }
	local hits = output.HitSpeed or output.Speed
	for _, bar in ipairs(BARS) do
		local each = output[bar[1] .. "BuildupAvg"]
		if isNumber(each) and each > 0 and isNumber(hits) and hits > 0 then found[bar[1] .. "BarTime"] = 100 / (each * hits) end
	end
	return found
end

-- What a skill and the character have, under the names above. prefix is "skill|part|", for the numbers of the skill; without
-- it there are only those of the character. A minion's numbers are the skill's, as "skill|part|minion:key". The number the
-- damage is made from, like "AverageDamage", is left out: it is the damage.
function numbers.read(output, prefix, damage, from)
	local found = {}
	local extra = derived(output, damage)
	for _, key in ipairs(order) do
		local value = extra[key]
		if value == nil then value = output[key] end
		local isOfSkill = names[key].of == "skill"
		if isNumber(value) and (prefix or not isOfSkill) then found[(isOfSkill and prefix or "") .. key] = value end
		local minion = prefix and output.Minion and output.Minion[key]
		if isNumber(minion) then found[prefix .. "minion:" .. key] = minion end
	end
	if prefix and from then found[prefix .. from] = nil end
	return found
end

-- The numbers PoB2's own tooltip shows for a change, in its order: the rows of the sidebar that hold for the skill and moved.
-- The tooltip also has the rows the sidebar hides, like a leech amount next to the leech rate, and those are left out.
local SHOWN = {}
for _, list in ipairs({ display.displayStats, display.minionDisplayStats }) do
	for _, entry in ipairs(list) do
		if entry.stat and entry.label and not entry.childStat and not entry.hideStat and entry.stat ~= "SkillDPS" then SHOWN[#SHOWN + 1] = { entry = entry, minion = list == display.minionDisplayStats } end
	end
end
function numbers.compared(after, before, flags, prefix)
	local found, seen = {}, {}
	for _, shown in ipairs(SHOWN) do
		local entry = shown.entry
		local a, b = after, before
		if shown.minion then a, b = after.Minion or {}, before.Minion or {} end
		local new, old = a[entry.stat], b[entry.stat]
		local hasNew, hasOld = isNumber(new), isNumber(old)
		if (hasNew or hasOld) and (not entry.flag or flags[entry.flag]) then
			new, old = hasNew and new or 0, hasOld and old or 0
			local diff = new - old
			-- A side without the number, like a skill you don't have yet, can't hold PoB2's condition for showing it.
			local holds = not entry.condFunc or hasNew and entry.condFunc(new, a) or hasOld and entry.condFunc(old, b)
			if (diff > 0.001 or diff < -0.001) and holds then
				local key = entry.stat
				local id = shown.minion and prefix .. "minion:" .. key or (names[key].of == "skill" and prefix or "") .. key
				if not seen[id] then seen[id], found[#found + 1] = true, id end
			end
		end
	end
	return found
end

-- The numbers PoB2's sidebar shows for this build: a row shows when its condition holds, or without one when it isn't 0.
-- With prefix, those of the skill and its minion; without, those of the character. PoB2 names some by what holds, like
-- Elemental Max Hit when fire, cold and lightning are alike, so the names it shows them by come along.
function numbers.sidebar(output, prefix, flags)
	local found, called = {}, {}
	for _, shown in ipairs(SHOWN) do
		local entry = shown.entry
		local values = output
		if shown.minion then values = output.Minion end
		local value = values and values[entry.stat]
		local isOfSkill = shown.minion or names[entry.stat].of == "skill"
		if isNumber(value) and (prefix ~= nil) == isOfSkill and (shown.minion or not entry.flag or flags[entry.flag]) then
			local holds
			if entry.condFunc then holds = entry.condFunc(value, values) else holds = value ~= 0 end
			if holds then
				found[#found + 1] = (prefix or "") .. (shown.minion and "minion:" or "") .. entry.stat
				if not shown.minion then called[entry.stat] = named(labelOf(entry)) end
			end
		end
	end
	return { shown = found, names = called }
end

local function aboutId(id) return names[id:match("([^|:]+)$")] end
local function isNever(id)
	local about = aboutId(id)
	return about and about.never
end
local function isBeyond(id, value)
	local about = aboutId(id)
	return about and about.reach and value > about.reach
end

-- How long a bar takes that a fight can fill, on the way to never, or nothing for another number.
local function toForever(id, value)
	local about = aboutId(id)
	return about and about.forever and value <= about.reach and about.forever - value or nil
end

-- What a number is worth to a search for the best: more is better, also where PoB2 says less is. A bar counts up to its
-- reach, and one that never fills as at its reach.
function numbers.worth(values, id)
	local about, value = aboutId(id) or {}, values[id]
	if about.reach then value = math.min(value or about.reach, about.reach) end
	return (value or 0) * (about.better == "down" and -1 or 1)
end

-- A crit multiplier says nothing about hits that can't crit, before or after.
local function isDeadCrit(id, after, before)
	local prefix = id:match("^(.-)CritMultiplier$")
	return prefix and ((after[prefix .. "CritChance"] or 0) == 0 or (before[prefix .. "CritChance"] or 0) == 0)
end

-- The part of a skill a number is about, like "Bonestorm|2|", or nothing for a number of the character.
local function partOf(id) return id:match("^(.-|%d+|)") end

-- Only the numbers that moved, as after minus before. A number one side lacks moved from or to nothing, apart from one
-- that is never without a value. One beyond its reach before and after did not move. A part of a skill that is gone after,
-- like the other part of a skill another one takes the place of, took its numbers along: only its damage says so. A bar a
-- fight can fill that stops or starts filling moved to or from forever, unless the part wasn't there before.
function numbers.moved(after, before)
	local found, left, had = {}, {}, {}
	for id in pairs(after) do
		local part = partOf(id)
		if part then left[part] = true end
	end
	for id in pairs(before) do
		local part = partOf(id)
		if part then had[part] = true end
	end
	for id, value in pairs(after) do
		local old = before[id]
		if old == nil and isNever(id) then
			local starts = had[partOf(id)] and toForever(id, value)
			found[id], old = starts and -starts or nil, value
		end
		old = old or 0
		local isFar = isBeyond(id, value) and isBeyond(id, old)
		if not isFar and math.abs(value - old) > 1e-9 * math.max(1, math.abs(old)) then found[id] = value - old end
	end
	for id, old in pairs(before) do
		if after[id] == nil and isNever(id) then found[id] = toForever(id, old)
		elseif after[id] == nil and old ~= 0 then found[id] = -old end
	end
	for id in pairs(found) do
		local part = partOf(id)
		if isDeadCrit(id, after, before) or part and not left[part] and id ~= part .. "damage" then found[id] = nil end
	end
	return found
end

-- What a change costs you: a part of a pool, or attributes, which only matter when you have too few.
local function priceOf(key)
	if key:find("^Req") then return "attributes" end
	return (key:find("Cost$") or key:find("Unreserved")) and "pool" or nil
end

-- Whether a change moves more than what gems and items ask of your attributes.
function numbers.isMoreThanNeeds(diff)
	for id in pairs(diff) do
		if priceOf(id) ~= "attributes" then return true end
	end
	return false
end

-- The name of a number for a skill with these flags.
function numbers.nameFor(key, flags)
	for _, each in ipairs(names[key].labels) do
		if (not each.flag or flags[each.flag]) and (not each.notFlag or not flags[each.notFlag]) then return each.text end
	end
	return names[key].labels[1] and names[key].labels[1].text or key
end

-- What the page needs to name and write every number. The names of a skill's numbers come with the skill. PoB2 can call
-- rows of two sections the same, like Hits before death for damaging hits and for all hits: those get their section, where
-- it says something else.
function numbers.catalogue()
	local list, uses = {}, {}
	for _, key in ipairs(order) do
		local name = numbers.nameFor(key, {})
		uses[name] = (uses[name] or 0) + 1
	end
	for index, key in ipairs(order) do
		local about, name = names[key], numbers.nameFor(key, {})
		local section = about.section and about.section:gsub('"', "")
		if uses[name] > 1 and section and section ~= name then name = name .. ", " .. section end
		list[index] = { key = key, name = name, section = about.section or "", of = about.of, digits = about.digits, unit = about.unit, scale = about.scale, better = about.better, tone = about.tone, sidebar = about.sidebar, derived = about.derived, never = about.never, reach = about.reach, forever = about.forever, bar = about.bar, share = about.share, price = priceOf(key) }
	end
	return list
end

-- The names that differ for this skill from the ones in the catalogue.
function numbers.namesFor(flags)
	local found = {}
	for _, key in ipairs(order) do
		if names[key].of == "skill" then
			local name = numbers.nameFor(key, flags)
			if name ~= numbers.nameFor(key, {}) then found[key] = name end
		end
	end
	return found
end

return numbers
