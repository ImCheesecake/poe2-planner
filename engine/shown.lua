-- What the page shows of a character before anything is measured: gear, skills and the passive tree.
return function(items, gems, numbering, findSkill)
	local shown = {}
	local spec, tab = build.spec, build.itemsTab

	local function write(text, ...) return (text:format(...)) end

	-- The stats at the top of an item.
	local function weapon(data)
		local lines, elements = {}, {}
		if data.PhysicalDPS then lines[1] = write("Physical Damage: %d-%d", data.PhysicalMin, data.PhysicalMax) end
		for _, kind in ipairs({ "Fire", "Cold", "Lightning" }) do
			if data[kind .. "DPS"] then elements[#elements + 1] = write("%d-%d", data[kind .. "Min"], data[kind .. "Max"]) end
		end
		if elements[1] then lines[#lines + 1] = "Elemental Damage: " .. table.concat(elements, ", ") end
		if data.ChaosDPS then lines[#lines + 1] = write("Chaos Damage: %d-%d", data.ChaosMin, data.ChaosMax) end
		lines[#lines + 1] = write("Critical Hit Chance: %.2f%%", data.CritChance)
		lines[#lines + 1] = write("Attacks per Second: %.2f", data.AttackRate)
		return lines
	end
	local function armour(item)
		local lines, block = {}, item.armourData.BlockChance or 0
		if block > 0 then lines[1] = write("Block chance: %d%%", block) end
		for _, kind in ipairs({ { "Armour", "Armour" }, { "Evasion", "Evasion Rating" }, { "EnergyShield", "Energy Shield" }, { "Ward", "Runic Ward" } }) do
			local value = item:GetArmourDataValue(kind[1], build.characterLevel)
			if value > 0 then lines[#lines + 1] = write("%s: %d", kind[2], value) end
		end
		return lines
	end
	local function charges(data) return write("Consumes %d of %d Charges on use", data.chargesUsed, data.chargesMax) end
	local function flask(data)
		local lines = {}
		for _, kind in ipairs({ "life", "mana" }) do
			if data[kind .. "Total"] then lines[#lines + 1] = write("Recovers %d %s over %.2f Seconds", data[kind .. "Total"], kind == "life" and "Life" or "Mana", data.duration) end
		end
		lines[#lines + 1] = charges(data)
		return lines
	end
	local function properties(item)
		local base = item.base
		local lines = base.weapon and weapon(item.weaponData[1]) or base.armour and armour(item) or base.flask and flask(item.flaskData)
			or base.charm and { write("Lasts %.2f Seconds", item.charmData.duration), charges(item.charmData) } or {}
		if (item.quality or 0) > 0 then table.insert(lines, 1, write("Quality: +%d%%", item.quality)) end
		table.insert(lines, 1, base.weapon and data.weaponTypeInfo[base.type] and data.weaponTypeInfo[base.type].label or base.type)
		return lines
	end
	-- PoB2 works out the level of an imported item again, and can get less than the game says.
	local function levelOf(item)
		for _, it in ipairs(lib.import and lib.import.equipment or {}) do
			if items.nameOf(item) == (it.name ~= "" and it.name or it.typeLine) then
				for _, need in ipairs(it.requirements or {}) do
					if need.name == "Level" then return tonumber(need.values[1][1]) end
				end
			end
		end
		return item.requirements and item.requirements.level or 0
	end
	local function needs(item)
		local needed, list, level = item.requirements or {}, {}, levelOf(item)
		if level > 1 then list[1] = "Level " .. level end
		for _, name in ipairs({ "Str", "Dex", "Int" }) do
			local amount = needed[name:lower() .. "Mod"] or needed[name:lower()] or 0
			if amount > 0 then list[#list + 1] = write("%d %s", amount, name) end
		end
		return list[1] and "Requires " .. table.concat(list, ", ") or ""
	end

	local PLACE = { enchantModLines = "implicit", implicitModLines = "implicit", runeModLines = "runeMods", explicitModLines = "mods" }
	-- What a charm does comes first, like in the game.
	local function effects(item)
		local lines = {}
		for index, line in ipairs(item.buffModLines or {}) do lines[index] = line.line end
		return lines
	end
	local function itemIn(slot)
		local item = items.worn(slot)
		if not item then return nil end
		local entry = { name = items.nameOf(item), base = item.title and item.baseName or "", on = item.baseName, rarity = item.rarity:lower(), props = properties(item), req = needs(item), grants = {}, implicit = {}, mods = effects(item), runeMods = {}, runes = {} }
		for _, line in ipairs(items.listLines(item)) do
			table.insert(entry[line.text:find("^Grants Skill") and "grants" or PLACE[line.kind]], line.text)
		end
		for _, rune in ipairs(item.runes or {}) do
			if rune ~= "None" then entry.runes[#entry.runes + 1] = rune end
		end
		entry.free = math.max(0, (item.itemSocketCount or 0) - #entry.runes)
		return entry
	end

	local function doesDamage(group)
		for _, active in ipairs(group.displaySkillList or {}) do
			if gems.canHit(active) then return true end
		end
		return false
	end

	-- How many support sockets of a skill are empty. Only GGG's import knows how many it has.
	local function freeIn(name)
		local free
		for _, skill in ipairs(lib.import and lib.import.skills or {}) do
			if skill.typeLine == name then free = math.max(free or 0, #(skill.sockets or {}) - #(skill.socketedItems or {})) end
		end
		return free
	end

	-- The words of a gem, like spell and minion, for what on the tree is about it.
	local function tagsOf(gem)
		local found = {}
		for tag in pairs(gem and gem.tags or {}) do found[#found + 1] = tag end
		table.sort(found)
		return found
	end

	-- The skills the player uses come first: the ones without supports are mostly what a weapon brings. The numbers start with
	-- the skill the build is about in PoB2, or with the one that holds the most gems.
	local function skillList()
		local list, main = {}, nil
		for index, group in ipairs(build.skillsTab.socketGroupList) do
			local entry, name = nil, (group.displayLabel or ""):match("^[^,]+")
			for _, gem in ipairs(group.gemList) do
				if not entry and gem.enabled and (gem.gemData or gem.grantedEffect) and not gems.isSupport(gem) then entry = gem end
			end
			local isMain = index == build.mainSocketGroup
			if entry and group.enabled and findSkill(name) == index and (isMain or not group.noSupports) then
				local effect = entry.gemData and entry.gemData.grantedEffect or entry.grantedEffect
				local inside = {}
				for _, gem in ipairs(group.gemList) do
					if gem ~= entry and gem.gemData then inside[#inside + 1] = { id = gem.gemId, name = gem.gemData.name, support = gems.isSupport(gem) or false } end
				end
				list[#list + 1] = { name = name, level = entry.level, text = effect.description or "", gems = inside, free = freeIn(name), tags = tagsOf(entry.gemData), weapons = entry.gemData and entry.gemData.weaponRequirements, hits = doesDamage(group) or nil, part = numbering.at(name, group, gems.currentPart(group)), place = (#inside > 0 and 0 or 1000) + index }
				if doesDamage(group) and (isMain or not main or not main.chosen and #inside > main.gems) then main = { name = name, gems = #inside, chosen = isMain, part = gems.currentPart(group) } end
			end
		end
		table.sort(list, function(a, b) return a.place < b.place end)
		return list, main or list[1] and { name = list[1].name, part = 1 } or {}
	end

	function shown.me()
		local worn, list, main = {}, skillList()
		for _, slot in ipairs(tab.orderedSlots) do
			if not slot.nodeId or spec.allocNodes[slot.nodeId] then worn[slot.slotName] = itemIn(slot) end
		end
		local enemy = build.configTab.input.enemyIsBoss or build.configTab:GetDefaultState("enemyIsBoss")
		return { enemy = enemy, level = build.characterLevel, class = spec.curClassName, ascendancy = spec.curAscendClassName ~= "None" and spec.curAscendClassName or nil, items = worn, skills = list, main = main.name, set = tab.activeItemSet.weaponSet }
	end

	local TYPES = { Normal = 0, Notable = 1, Keystone = 2, Socket = 3, AscendClassStart = 4, ClassStart = 5 }
	-- Some nodes are only there with another one taken, like those of the Oracle.
	local function isUnlocked(node)
		for _, id in ipairs(node.unlockConstraint and node.unlockConstraint.nodes or {}) do
			if not spec.allocNodes[id] then return false end
		end
		return true
	end
	local function isVisible(node)
		local ascendancy = spec.curAscendClass and (spec.curAscendClass.replace or spec.curAscendClassBaseName)
		return TYPES[node.type] and node.x and (not node.ascendancyName or node.ascendancyName == ascendancy or node.ascendancyName == spec.curAscendClassName) and (not node.variantRequirement or spec:IsNodeVariantVisible(node)) and isUnlocked(node)
	end

	-- A line between two nodes: straight, an arc with a radius of its own, or one around the middle of their group.
	local NO_ORBIT = 2147483647
	local function line(node, other, orbit)
		if orbit == NO_ORBIT then orbit = 0 end
		local radii, scale = spec.tree.orbitRadii, spec.tree.scaleImage
		local entry = { node.id, other.id }
		if orbit ~= 0 and radii[math.abs(orbit) + 1] then
			entry[3] = math.floor(radii[math.abs(orbit) + 1] * scale * (orbit > 0 and 1 or -1) + 0.5)
		elseif orbit == 0 and node.group and node.group == other.group and node.o == other.o and (node.o or 0) > 0 then
			entry[3], entry[4], entry[5] = 0, math.floor(node.group.x * scale + 0.5), math.floor(node.group.y * scale + 0.5)
		end
		return entry
	end

	-- The whole tree as this character sees it, with the nodes it has and what was chosen on them. A node names its icon and its
	-- frames by PoB2's names for those pictures, as numbers in the lists icons and frames.
	function shown.tree()
		local nodes, links, taken, icons, frames, numbers = {}, {}, {}, {}, {}, {}
		local function numberOf(list, key, value)
			if not numbers[key] then
				list[#list + 1] = value
				numbers[key] = #list - 1
			end
			return numbers[key]
		end
		local function frameOf(overlay)
			if not overlay then return -1 end
			local names = { overlay.alloc, overlay.path, overlay.unalloc }
			return numberOf(frames, "frame " .. table.concat(names, ","), names)
		end
		local order = {}
		for id in pairs(spec.nodes) do order[#order + 1] = id end
		table.sort(order)
		for _, id in ipairs(order) do
			local node = spec.nodes[id]
			if isVisible(node) then
				local icon = node.icon and numberOf(icons, "icon " .. node.icon, node.icon) or -1
				nodes[#nodes + 1] = { id, math.floor(node.x + 0.5), math.floor(node.y + 0.5), TYPES[node.type], icon, node.dn or node.name or "", node.sd or {}, node.ascendancyName and 1 or 0, frameOf(node.overlay) }
				if node.alloc then taken[tostring(id)] = node.allocMode or 0 end
				for _, connection in ipairs(spec.tree.nodes[id].connections or {}) do
					local other = spec.nodes[connection.id]
					if other and isVisible(other) and (node.ascendancyName ~= nil) == (other.ascendancyName ~= nil) then links[#links + 1] = line(node, other, connection.orbit) end
				end
			end
		end
		local art = spec.curAscendClass and spec.curAscendClass.background
		return { nodes = nodes, links = links, icons = icons, frames = frames, taken = taken, art = art and { math.floor(art.x + 0.5), math.floor(art.y + 0.5) } or nil }
	end

	return shown
end
