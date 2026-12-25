-- The act a character is in, which decides the resistance penalty. Quest rewards are nodes on the tree, and count when taken.
local acts = {}
local config = build.configTab.input
local ENDGAME = -60
local MAPS = 7

-- PoB2's tree says which act a reward is from only in the name of its picture, like a4tattoostr.dds. Three have none.
local function actOf(node)
	return tonumber(node.icon and node.icon:match("/a(%d)[^/]*%.dds$") or "")
end

-- The last act with a reward the character took.
local function ofRewards()
	local act = 1
	for _, node in pairs(build.spec.allocNodes) do
		if node.isQuestReward then act = math.max(act, actOf(node) or 1) end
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
-- the rewards decide, as they do for an import. When the level is ahead of the rewards nothing says which one is right, and the
-- page asks. A high level without rewards is an old code from the endgame.
function acts.start()
	local penalty = config.resistancePenalty
	if not lib.import and penalty ~= ENDGAME then return 1 - penalty / 10 end
	local level, rewards = ofLevel(), ofRewards()
	if level <= rewards then return rewards end
	if level == MAPS and (rewards == MAPS - 1 or not lib.import) then return MAPS end
	return lib.import and rewards or level, { level = level, rewards = rewards }
end

return acts
