-- Brings PoB2 up to date after a change: which skills the items give, and which weapon sets each skill works with.
-- PoB2 itself also works out everything its own screens show then, which takes ten to thirty times as long.
local calcs, skillsTab = build.calcsTab.calcs, build.skillsTab

return function()
	wipeGlobalCache()
	build.outputRevision = build.outputRevision + 1
	for _, node in pairs(build.spec.nodes) do node.finalModList = node.modList end
	local env = calcs.initEnv(build, "MAIN")
	if skillsTab:ReconcileSocketGroupWeaponSets(env) then
		wipeGlobalCache()
		env = calcs.initEnv(build, "MAIN")
		skillsTab:CacheSocketGroupWeaponSetValidity(env)
	end
	build.calcsTab.mainEnv = env
end
