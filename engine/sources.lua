-- PoB2 measures every skill that could trigger the main one again for each what-if (getSourceData in CalcTriggers.lua),
-- without the main skill. Its comment calls them "shared by one calculator override's passes": the parts of a skill
-- measured with one change are such passes. Only where PoB2 keeps them itself: a skill measured as a source of another
-- gets no such cache from PoB2, as it is measured without more skills.
local sources = {}
local shared

function sources.listen()
	local calcs = build.calcsTab.calcs
	local perform = calcs.perform
	calcs.perform = function(env, ...)
		if shared and env.mode == "CALCULATOR" and env.triggerSourceCache then env.triggerSourceCache = shared end
		return perform(env, ...)
	end
end

-- Runs the passes of one change, measuring the skills that trigger once.
function sources.sharedBy(run)
	shared = {}
	local ok, result = pcall(run)
	shared = nil
	if not ok then error(result, 0) end
	return result
end

return sources
