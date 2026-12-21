-- Another skill: instead of one of yours, or next to them.
return function(gems, refresh)
	local skills = {}

	local function listed()
		return build.skillsTab.socketGroupList
	end

	local function remove(group)
		for index, other in ipairs(listed()) do
			if other == group then return table.remove(listed(), index) end
		end
	end

	-- The groups another skill takes the place of. PoB2 measures a group that is off as the main one, also one that is off in
	-- the build itself, so being off doesn't say which these are.
	local replaced = setmetatable({}, { __mode = "k" })
	function skills.isReplaced(group)
		return replaced[group] == true
	end

	-- Switches the old skill off while another one takes its place. Returns how to put it back as it was.
	function skills.replace(old)
		if not old then return function() end end
		local was = old.enabled
		old.enabled, replaced[old] = false, true
		return function() old.enabled, replaced[old] = was, nil end
	end

	-- Puts the skill on the character, at the level they can use. Returns its group and that level.
	function skills.add(gem)
		local level = gems.levelFor(gem.grantedEffect, gem.naturalMaxLevel, build.characterLevel)
		local group = { label = "", enabled = true, gemList = { gems.instance(gem, level) } }
		table.insert(listed(), group)
		build.skillsTab:ProcessSocketGroup(group)
		return group, level
	end

	-- Lets PoB2 look at all the groups in one go: which weapon sets each skill works with, and which supports of the old
	-- skill fit it.
	local function settle(groups, old)
		refresh()
		for _, group in ipairs(groups) do
			for _, support in ipairs(old and gems.supports(old) or {}) do
				if gems.fits(support.gemData, group) then table.insert(group.gemList, gems.instance(support.gemData)) end
			end
			build.skillsTab:ProcessSocketGroup(group)
		end
	end

	-- Swaps a skill for another one, or adds one when there is no old one.
	function skills.put(gem, old)
		local group, level = skills.add(gem)
		settle({ group }, old)
		skills.replace(old)
		return level
	end

	-- Runs a question for each skill while it is on the character and the old one is off.
	local function oneByOne(groups, old, run)
		local putBack = skills.replace(old)
		for index, group in pairs(groups) do
			table.insert(listed(), group)
			local ok, problem = pcall(run, index, #listed())
			remove(group)
			if not ok then groups[index] = nil end
		end
		putBack()
	end

	-- Measures many skills, each alone. isWorth(place) is a quick look that drops the ones that do nothing: the exact
	-- answer takes PoB2 much longer. Calls visit(gem, level, place) for the rest and returns those answers and the dropped gems.
	function skills.each(wanted, old, isWorth, visit)
		local groups, levels, found, rest = {}, {}, {}, {}
		for index, gem in ipairs(wanted) do
			groups[index], levels[index] = skills.add(gem)
			remove(groups[index])
		end
		oneByOne(groups, old, function(index, place)
			if not isWorth(place) then groups[index] = nil end
		end)
		local kept = {}
		for index, gem in ipairs(wanted) do
			if groups[index] then kept[#kept + 1] = groups[index] else rest[#rest + 1] = gem end
		end
		for _, group in ipairs(kept) do table.insert(listed(), group) end
		settle(kept, old)
		for _, group in ipairs(kept) do remove(group) end
		oneByOne(groups, old, function(index, place) found[#found + 1] = visit(wanted[index], levels[index], place) end)
		refresh()
		return found, rest
	end

	return skills
end
