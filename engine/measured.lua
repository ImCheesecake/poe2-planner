-- Which skill PoB2 measured for an answer. PoB2 measures the skill at the main group's place in its list, or the group's
-- last one when the list got shorter (CalcSetup.lua), like when a support that brings a skill is taken out. So a part of
-- a skill is its own skill: at another place in the list it is measured again there, and without it the part is gone.
local measured = {}
-- For each answer: the id of the skill PoB2 measured, and the group and id of each skill in PoB2's list. Not PoB2's player:
-- that holds the answer, and LuaJIT never lets go of a weak key its value holds.
local skillsOf = setmetatable({}, { __mode = "k" })

function measured.listen()
	local calcs = build.calcsTab.calcs
	local perform = calcs.perform
	calcs.perform = function(env, ...)
		perform(env, ...)
		local player, groups, ids = env.player, {}, {}
		for index, active in ipairs(player.activeSkillList) do
			groups[index], ids[index] = active.socketGroup, active.activeEffect.grantedEffect.id
		end
		local main = player.mainSkill
		skillsOf[player.output] = { main = main and main.activeEffect.grantedEffect.id, groups = groups, ids = ids }
	end
end

-- The place in the group's list of the skill with this effect, as PoB2 listed the group for the answer.
local function placeOf(skills, group, effect)
	local place = 0
	for index, each in ipairs(skills.groups) do
		if each == group then
			place = place + 1
			if skills.ids[index] == effect.id then return place end
		end
	end
end

-- Runs a what-if for a part of the group, chosen with gems.choosePart. The answer, and whether the part is gone.
function measured.part(run, group, part)
	local result = run()
	local skills = skillsOf[result]
	if not part or not skills or skills.main == part.effect.id then return result, false end
	local place = placeOf(skills, group, part.effect)
	if not place then return result, true end
	local before = group.mainActiveSkill
	group.mainActiveSkill = place
	local ok, again = pcall(run)
	group.mainActiveSkill = before
	if not ok then error(again, 0) end
	return again, false
end

return measured
