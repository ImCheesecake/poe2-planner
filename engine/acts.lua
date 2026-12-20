-- The act a character is in. It decides the resistance penalty and which quest rewards count.
local acts = {}
local config = build.configTab.input
local ENDGAME = -60

local function nameOf(quest) return "quest" .. quest.Description .. quest.Area .. quest.Info end
acts.nameOf = nameOf

local function plain(text)
	return (text:gsub("%[([^%]|]*)|?([^%]]*)%]", function(a, b) return b ~= "" and b or a end):lower():gsub("global ", ""):gsub("%s+", " "):gsub("^ ", ""):gsub(" $", ""))
end

-- The rewards the player chose are in GGG's import, and PoB2 0.26.0 doesn't read them.
-- The fixed ones aren't in the import at all, so every one up to that act counts as taken.
local function chooseFromImport(passives)
	local chosen = {}
	for _, node in pairs(passives.skill_overrides or {}) do
		for _, line in ipairs(node.isFree and node.stats or {}) do
			chosen[plain(line)] = true
		end
	end
	for _, quest in ipairs(data.questRewards) do
		for _, option in ipairs(quest.Options or {}) do
			local all = true
			for line in option:gmatch("[^\r\n]+") do
				all = all and chosen[plain(line)]
			end
			if all and quest.useConfig then config[nameOf(quest)] = option end
		end
	end
end

-- The last act with a reward you chose.
local function ofRewards()
	local act = 1
	for _, quest in ipairs(data.questRewards) do
		local chosen = quest.Options and config[nameOf(quest)]
		if chosen and chosen ~= "None" then act = math.max(act, quest.Act) end
	end
	return act
end

-- PoB2's own list of the level at which each act starts.
local function ofLevel()
	local act = 1
	for number, start in ipairs(build.acts) do
		if build.characterLevel >= start.level then act = number end
	end
	return act
end

-- A code can say which penalty to use. It leaves out the endgame's, because that is what PoB2 starts with, so there the level and
-- the rewards decide.
function acts.start()
	if lib.import then
		chooseFromImport(lib.import.passives)
		return ofRewards()
	end
	local penalty = config.resistancePenalty
	return penalty ~= ENDGAME and 1 - penalty / 10 or math.max(ofLevel(), ofRewards())
end

return acts
