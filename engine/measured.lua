-- Which skill PoB2 measured for an answer. PoB2 measures the skill at the main group's place in its list, or the group's
-- last one when the list got shorter (CalcSetup.lua), like when a support that brings a skill is taken out. So a part of
-- a skill is its own skill: at another place in the list it is measured again there, and without it the part is gone.
local measured = {}
local playerOf = setmetatable({}, { __mode = "k" })

function measured.listen()
	local calcs = build.calcsTab.calcs
	local perform = calcs.perform
	calcs.perform = function(env, ...)
		perform(env, ...)
		playerOf[env.player.output] = env.player
	end
end

-- The place in the group's list of the skill with this effect, as PoB2 listed the group for the answer.
local function placeOf(output, group, effect)
	local player, place = playerOf[output], 0
	for _, active in ipairs(player and player.activeSkillList or {}) do
		if active.socketGroup == group then
			place = place + 1
			if active.activeEffect.grantedEffect.id == effect.id then return place end
		end
	end
end

-- Runs a what-if for a part of the group, chosen with gems.choosePart. The answer, and whether the part is gone.
function measured.part(run, group, part)
	local result = run()
	local player = playerOf[result]
	if not part or not player or player.mainSkill.activeEffect.grantedEffect.id == part.effect.id then return result, false end
	local place = placeOf(result, group, part.effect)
	if not place then return result, true end
	local before = group.mainActiveSkill
	group.mainActiveSkill = place
	local ok, again = pcall(run)
	group.mainActiveSkill = before
	if not ok then error(again, 0) end
	return again, false
end

return measured
