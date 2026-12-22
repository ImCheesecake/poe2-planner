-- What could go in a slot: PoB2's lists of bases and of unique items.
local bases = {}

-- Where PoB2 keeps the lines of an item.
bases.LINES = { "enchantModLines", "implicitModLines", "runeModLines", "explicitModLines" }

-- A base as the game drops it, with what is built in: without those lines PoB2 leaves it out.
function bases.white(base)
	local lines = base.implicit and "\n" .. base.implicit or ""
	local _, count = lines:gsub("\n", "")
	return "Rarity: NORMAL\n" .. base.name .. "\nImplicits: " .. count .. lines
end

-- Blank items for a slot type. A jewel is a rare one without stats, the rest are the plain base.
function bases.blank(type, sub)
	local found = {}
	for _, base in pairs(data.itemBases) do
		local level = base.req and base.req.level or 0
		if base.type == type and not base.hidden and (type ~= "Jewel" or not base.subType) and (not sub or base.subType == sub) and level <= build.characterLevel then
			local raw = type == "Jewel" and "Rarity: RARE\nNew " .. base.name .. "\n" .. base.name or "Rarity: NORMAL\n" .. base.name
			found[#found + 1] = { name = base.name, level = level, raw = raw, text = base.charm and base.charm.buff or {}, when = base.charm and base.implicit or nil }
		end
	end
	table.sort(found, function(a, b) return a.name < b.name end)
	return found
end

-- A unique as the text of one item: only its current version, on its normal base, every roll in the middle.
local function asOneItem(listed)
	local item = new("Item"):Item(listed:BuildRaw())
	for _, kind in ipairs(bases.LINES) do
		local lines = {}
		for _, line in ipairs(item[kind] or {}) do
			if item:CheckModLineVariant(line) then
				line.line = itemLib.applyRange(line.line, 0.5, line.valueScalar, line.corruptedRange)
				line.range, line.variantList, line.baseVariantList = nil, nil, nil
				lines[#lines + 1] = line
			end
		end
		item[kind] = lines
	end
	item.variantList, item.variant, item.hasAltVariant, item.baseList = nil, nil, nil, nil
	-- What is left of the other bases would turn the item into one of them when it is read again.
	return (item:BuildRaw():gsub("\n{base:[%d,]+}[^\n]*", ""))
end

-- Which of its versions a unique is listed as, when the game has more than one at the same time. Some have several at once,
-- like the four of Mageblood.
local function versionOf(listed)
	local count, names = 0, {}
	for _, name in ipairs(listed.variantList or {}) do
		if not name:find("Pre %d") and not name:find("^%d") and name ~= "Current" then count = count + 1 end
	end
	if count < 2 then return end
	for _, which in ipairs({ "", "Alt", "Alt2", "Alt3", "Alt4", "Alt5" }) do
		local name = (which == "" or listed["has" .. which:gsub("Alt", "AltVariant")]) and listed.variantList[listed["variant" .. which]]
		if name and name ~= "Current" then names[#names + 1] = name end
	end
	return { names = names, count = count }
end

local uniques = {}

-- The uniques that fit a slot, in order of name. Only what fits changes with the character, so each is read once.
function bases.uniques(slotName)
	local found = {}
	for name, listed in pairs(main.uniqueDB.list) do
		if not listed.unreleased and build.itemsTab:IsItemValidForSlot(listed, slotName) then
			if not uniques[name] then
				uniques[name] = { name = name, raw = asOneItem(listed), version = versionOf(listed), level = listed.requirements and listed.requirements.level or 0 }
			end
			found[#found + 1] = uniques[name]
		end
	end
	table.sort(found, function(a, b) return a.name < b.name end)
	return found
end

return bases
