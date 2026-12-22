-- Spending the right kind of point: normal, one of a weapon set (red, green, blue) or ascendancy.
local points = {}

-- Keystones, jewel sockets and ascendancy nodes never take a point of a weapon set.
local function colourFor(node, colour)
	if node.ascendancyName or node.type == "Keystone" or node.type == "Socket" or node.containJewelSocket then return "normal" end
	return colour or "normal"
end

function points.path(node, colour)
	return tree.path(node, colourFor(node, colour))
end

function points.isOwnAscendancy(node)
	return node.ascendancyName == build.spec.curAscendClassName and node.type ~= "AscendClassStart"
end

-- Back to the node as the tree has it, without an attribute or an option chosen on it.
local function unchoose(node)
	build.spec.hashOverrides[node.id] = nil
	build.spec:ReplaceNode(node, build.spec.tree.nodes[node.id])
end

-- PoB2 0.27.0 can't read "Chosen Skill has ... no Reservation" (Target: Cadigan's Forge) and would take Spirit for the skill.
-- It reads every node again after a change in the tree, so this comes before each measurement.
function points.dropReservations()
	for _, node in pairs(build.spec.allocNodes) do
		local text = table.concat(node.sd or {}, "\n")
		local skill = text:find("Chosen Skill has [^\n]*no Reservation") and text:match("Grants Skill: ([^\n]+)")
		for _, kind in ipairs(skill and #node.modList:List(nil, "SkillData") == 0 and { "Flat", "Percent" } or {}) do
			node.modList:NewMod("SkillData", "LIST", { key = "SpiritReservation" .. kind .. "Forced", value = 0 }, "Tree:" .. node.id, { type = "SkillName", skillName = skill })
		end
	end
end

function points.take(node, path, colour, option)
	tree.take(node, path, colourFor(node, colour))
	-- PoB2 picks Strength on new attribute nodes. Which one you'd pick isn't known, so none is counted.
	for _, step in ipairs(path) do
		if step.isAttribute then unchoose(step) end
	end
	if option then build.spec:SwitchVariantNode(node.id, option) end
end

-- What you can choose on a node like The Grand Heist. Some options only have the name of the node, so those are called
-- after what they grant.
function points.options(node)
	local list = {}
	for index, option in ipairs(node.isMultipleChoiceVariant and build.spec.tree.nodes[node.id].options or {}) do
		local text = option.sd or option.stats or {}
		local grants = table.concat(text, "\n"):match("Grants %a+: ([^\n]+)")
		list[index] = { id = option.effectId, name = grants or option.dn or option.name, text = text }
	end
	return list
end

-- The option chosen on a node now.
function points.chosen(node)
	local override = build.spec.hashOverrides[node.id]
	return override and override.variantEffectId
end

-- Runs work as if the path was taken in that colour, with the option chosen on the node. Nothing stays changed.
function points.as(node, path, colour, option, work)
	local modes, set, before = {}, {}, points.chosen(node)
	for _, step in ipairs(path) do
		modes[step], set[step] = step.allocMode or 0, true
		step.allocMode = lib.COLOURS[colourFor(step, colour)]
	end
	if option then build.spec:SwitchVariantNode(node.id, option) end
	local ok, result = pcall(work, set)
	if option then unchoose(node) end
	if option and before then build.spec:SwitchVariantNode(node.id, before) end
	for step, mode in pairs(modes) do step.allocMode = mode end
	if not ok then error(result, 0) end
	return result
end

-- The lines of a node PoB2 can't read, so it counts nothing of them.
function points.unread(node)
	local lines = {}
	for index, line in ipairs(node.sd or {}) do
		local mod = (node.mods or {})[index]
		if mod and not mod.combined and (not mod.list or mod.extra) then lines[#lines + 1] = line end
	end
	return lines[1] and lines or nil
end

-- Points spent, the way the game counts them: what an item or the ascendancy gives for free is left out.
function points.count()
	local count = { normal = 0, red = 0, green = 0, ascendancy = 0 }
	for _, node in pairs(build.spec.allocNodes) do
		if node.type ~= "ClassStart" and node.type ~= "AscendClassStart" and node.isFreeAllocate == nil and not node.isMultipleChoiceOption then
			local kind = node.ascendancyName and "ascendancy" or lib.COLOUR_NAMES[node.allocMode or 0]
			count[kind] = (count[kind] or 0) + 1
		end
	end
	return count
end

return points
