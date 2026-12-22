-- Quest rewards in codes from before PoB2 0.27.0. Those codes hold them as settings, which 0.27.0 doesn't read: it has the
-- rewards as nodes on the tree. A setting that is on by default is only in the code when it's off.
local rewards = {}

local ALWAYS = {
	{ "Act 1ClearfellBeira", 34570 },
	{ "Act 1FreythornKing In The Mists", 46213 },
	{ "Act 1Ogham ManorCandlemass", 17386 },
	{ "Act 2Spires of DesharSisters of Garukhan Shrine", 49308 },
	{ "Act 3Azak BogIgnagduk", 14354 },
	{ "Act 3Jiquani's MachinariumBlackjaw", 49123 },
	{ "Act 4Eye of HinekoraSilent Hall", 9654 },
	{ "Interlude 2Khari CrossingMolten Shrine", 48343 },
	{ "Interlude 3Kriar VillageLythara", 55625 },
}
-- The node of each choice, and its option by a word from what was chosen.
local CHOSEN = {
	{ "Act 2Valley of the TitansMedallion", 22820, { ["Charm Charges"] = 59392, ["Charm Effect"] = 53229 } },
	{ "Act 3Venom CryptsVenom Draught", 52660, { ["Stun"] = 51539, ["Ailment"] = 1322, ["Mana"] = 23584 } },
	{ "Act 4Eye of HinekoraTribal Medicine", 61963, { ["Global Armour"] = 53541, ["Deflection"] = 28333 } },
	{ "Act 4Halls Of The DeadTawhoa's Test", 30762, { ["Dexterity"] = 27836, ["Lightning"] = 24890 } },
	{ "Act 4Halls Of The DeadTasalio's Test", 61559, { ["Intelligence"] = 29191, ["Cold"] = 37405 } },
	{ "Act 4Halls Of The DeadNgamahu's Test", 7855, { ["Strength"] = 28411, ["Fire"] = 47471 } },
	{ "Act 4Abandoned PrisonGoddess of Justice", 64768, { ["Life"] = 37114, ["Mana"] = 57480 } },
}

local function settingsIn(code)
	local settings, isOld = {}, false
	for input in code:gmatch("<Input ([^>]*)/>") do
		local name = input:match('name="quest([^"]+)"')
		if name then
			isOld = true
			settings[name:gsub("&apos;", "'"):gsub("&#39;", "'")] = input:match('string="([^"]*)"') or input:match('boolean="([^"]*)"')
		end
	end
	return isOld and settings
end

local function nodesFrom(settings)
	local nodes, overrides = {}, {}
	for _, reward in ipairs(ALWAYS) do
		if settings[reward[1]] ~= "false" then nodes[#nodes + 1] = reward[2] end
	end
	for _, reward in ipairs(CHOSEN) do
		for word, effect in pairs(reward[3]) do
			if (settings[reward[1]] or ""):find(word, 1, true) then
				nodes[#nodes + 1] = reward[2]
				overrides[#overrides + 1] = ('<VariantOverride effectId="%d" nodeId="%d"/>'):format(effect, reward[2])
			end
		end
	end
	return table.concat(nodes, ","), table.concat(overrides)
end

-- The code with its rewards as nodes, or the same code when it has none as settings.
function rewards.asNodes(code)
	local settings = settingsIn(code)
	if not settings then return code end
	local nodes, overrides = nodesFrom(settings)
	return (code:gsub("(<Spec .-)(</Spec>)", function(spec, ending)
		spec = spec:gsub(' nodes="([^"]*)"', function(taken) return (' nodes="%s"'):format(taken == "" and nodes or taken .. "," .. nodes) end, 1)
		local added
		spec, added = spec:gsub("<Overrides>", "<Overrides>" .. overrides, 1)
		return spec .. (added == 0 and "<Overrides>" .. overrides .. "</Overrides>" or "") .. ending
	end))
end

return rewards
