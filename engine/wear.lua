-- Puts items on for real and takes them off again. PoB2's what-ifs keep the skills of the item you wear and leave an off
-- hand on that no longer fits, so items that change either can only be measured this way.
local wear = {}
local tab, skillsTab = build.itemsTab, build.skillsTab

-- The items of the import, by id.
local imported = {}
for _, slot in pairs(tab.slots) do imported[slot.selItemId] = true end

-- The skills an item brings, as text to compare.
local function skillsOf(item)
	local found = {}
	for index, skill in ipairs(item and item.grantedSkills or {}) do found[index] = skill.skillId .. " " .. (skill.level or 0) end
	return table.concat(found, ",")
end

-- The off hand next to a main hand, with the item in it. Nothing for any other slot or an empty hand.
function wear.offHand(slot)
	local side = slot.slotName:match("^Weapon 1(.*)")
	local off = side and tab.slots["Weapon 2" .. side]
	return off, off and tab.items[off.selItemId]
end

-- Whether the off hand can stay when this item goes in the main hand.
local function leavesRoom(slot, item)
	local off, there = wear.offHand(slot)
	if not there or not item then return true end
	local id = item.id or -1
	local was = tab.items[id]
	tab.items[id] = item
	local fits = tab:IsItemValidForSlot(there, off.slotName, setmetatable({ [slot.slotName] = { selItemId = id } }, { __index = tab.activeItemSet }))
	tab.items[id] = was
	return fits
end

function wear.mainHand(slot)
	local side = slot.slotName:match("^Weapon 2(.*)")
	return side and tab.slots["Weapon 1" .. side]
end

-- Whether an item can go in a slot with what is in the other hand.
function wear.fits(slot, item)
	local there = wear.mainHand(slot)
	return not there or not tab.items[there.selItemId] or tab:IsItemValidForSlot(item, slot.slotName)
end

-- What you wear in other slots that doesn't count while this item is on: an off hand without room, and what the item
-- forbids ("Can't use Body Armour"). PoB2 leaves the last ones out of its numbers by itself.
function wear.stops(slot, item)
	local found = {}
	local function add(other)
		local there = other and other ~= slot and tab.items[other.selItemId]
		if there then found[#found + 1] = { slot = other.slotName, name = there.title or there.name } end
	end
	if not item then return found end
	if not leavesRoom(slot, item) then add((wear.offHand(slot))) end
	for _, mod in ipairs(item.slotModList and item.slotModList[slot.slotNum] or item.modList or {}) do
		for _, tag in ipairs(mod) do
			if tag.type == "DisablesItem" then add(tab.slots[tag.slotName]) end
		end
	end
	return found
end

-- The names of the skills that go when this item makes room for another one.
function wear.loses(old, new)
	local names, stays = {}, {}
	for _, skill in ipairs(new and new.grantedSkills or {}) do stays[skill.skillId] = true end
	for _, skill in ipairs(old and old.grantedSkills or {}) do
		local effect = data.skills[skill.skillId]
		if effect and not stays[skill.skillId] then names[#names + 1] = effect.name end
	end
	return names
end

-- The import lists a skill of an item like one of your own, with its supports, and PoB2 keeps that copy when the item is off.
local function dropSkills(names)
	local list, gone = skillsTab.socketGroupList, {}
	for _, name in ipairs(names) do gone[name] = true end
	for _, slot in pairs(tab.slots) do
		for _, skill in ipairs((tab.items[slot.selItemId] or {}).grantedSkills or {}) do
			local effect = data.skills[skill.skillId]
			if effect then gone[effect.name] = nil end
		end
	end
	for index = #list, 1, -1 do
		if gone[list[index].displayLabel or ""] and not list[index].source then table.remove(list, index) end
	end
end

function wear.needsItOn(slot, item)
	return skillsOf(item) ~= skillsOf(tab.items[slot.selItemId]) or not leavesRoom(slot, item)
end

-- Puts an item in a slot, or empties it. An off hand without room comes off.
function wear.put(slot, item)
	if item and not item.id then tab:AddItem(item, true) end
	local off, fits = wear.offHand(slot), leavesRoom(slot, item)
	local names = imported[slot.selItemId] and wear.loses(tab.items[slot.selItemId], item) or {}
	slot:SetSelItemId(item and item.id or 0)
	dropSkills(names)
	if not fits then off:SetSelItemId(0) end
end

function wear.forget(item)
	if not item.id then return end
	tab.items[item.id] = nil
	for index = #tab.itemOrderList, 1, -1 do
		if tab.itemOrderList[index] == item.id then table.remove(tab.itemOrderList, index) end
	end
	item.id = nil
end

-- PoB2 adds and removes the skills of items by itself, and decides again which weapon sets each skill works with.
local function keepSkills()
	local list, kept = skillsTab.socketGroupList, {}
	for index, group in ipairs(list) do
		kept[index] = { group = group, gems = { unpack(group.gemList) }, set1 = group.set1, set2 = group.set2, set3 = group.set3, forcedBoth = group.forcedBoth }
	end
	return function()
		wipeTable(list)
		for index, was in ipairs(kept) do
			local group = was.group
			group.gemList, group.set1, group.set2, group.set3, group.forcedBoth = was.gems, was.set1, was.set2, was.set3, was.forcedBoth
			list[index] = group
		end
	end
end

-- Runs a question with another item in a slot, or with the slot empty.
function wear.with(slot, item, run)
	local back, on, isNew = keepSkills(), {}, item and not item.id
	local main = build.mainSocketGroup
	for name, other in pairs(tab.slots) do on[name] = other.selItemId end
	local ok, result = pcall(function()
		wear.put(slot, item)
		return run()
	end)
	for name, id in pairs(on) do
		if tab.slots[name].selItemId ~= id then tab.slots[name]:SetSelItemId(id) end
	end
	if isNew then wear.forget(item) end
	back()
	build.mainSocketGroup = main
	if not ok then error(result, 0) end
	return result
end

return wear
