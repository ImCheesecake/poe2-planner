-- The page knows a part of a skill by its number in the build without tests. A test that brings or takes a skill, like a
-- support with a skill of its own, moves the others in the group's list, so a part is found by its skill there. A part a
-- test brings gets a number after the build's own.
return function(gems)
	local numbering = {}
	local own = {}

	local function isSame(a, b) return a.effect.id == b.effect.id and a.set == b.set end

	-- The parts of every skill as the build has them now. PoB2 lists them after a refresh.
	function numbering.ofBuild()
		local found = {}
		for index, group in ipairs(build.skillsTab.socketGroupList) do
			local name = group.displayLabel and group.displayLabel:match("^[^,]+")
			if name and lib.findSkill(name) == index then found[name] = gems.partsOf(group) end
		end
		return found
	end

	-- Numbers the parts as in this build from now on.
	function numbering.use(parts) own = parts or {} end

	-- The number of each part of the group, in the group's order.
	local function numbersOf(name, group)
		local mine, found, extra = own[name], {}, 0
		for place, part in ipairs(gems.partsOf(group)) do
			local number = not mine and place or nil
			for at, each in ipairs(mine or {}) do
				if isSame(each, part) then number = at end
			end
			if not number then extra, number = extra + 1, #mine + extra + 1 end
			found[place] = number
		end
		return found
	end

	function numbering.at(name, group, place) return numbersOf(name, group)[place] end

	-- Chooses the part with this number for PoB2 to measure. Returns the part, or nothing and true when it is gone.
	function numbering.choose(name, group, number)
		for place, at in ipairs(numbersOf(name, group)) do
			if at == number then return gems.choosePart(group, place), false end
		end
		return nil, true
	end

	return numbering
end
