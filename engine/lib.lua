-- Shared by every script: starts PoB2 without its window, loads the character, measures it.
package.path = "./lua/?.lua;./lua/?/init.lua;" .. package.path
package.cpath = "./?.dll;" .. package.cpath
arg = {}
dofile("HeadlessWrapper.lua")

local dkjson = require("dkjson")
local lib = {}

-- The colours players see. The numbers are PoB2's allocMode. Blue is the third weapon set, which only some characters have.
lib.COLOURS = { normal = 0, red = 1, green = 2, blue = 3 }
lib.COLOUR_NAMES = { [0] = "normal", [1] = "red", [2] = "green", [3] = "blue" }

function lib.readJson(path)
	local file = assert(io.open(path, "rb"))
	local text = file:read("*a")
	file:close()
	return assert(dkjson.decode(text))
end

function lib.answer(result)
	print("@@ANSWER " .. dkjson.encode(result))
	io.stdout:flush()
end

-- Ends the script with a message for the user.
function lib.fail(message)
	lib.answer({ error = message })
	os.exit(0)
end

lib.request = lib.readJson(os.getenv("POE2_REQUEST"))

function lib.refresh()
	build.buildFlag = true
	runCallback("OnFrame")
end

local function findSkillGroups()
	local groups, names = {}, {}
	for index, group in ipairs(build.skillsTab.socketGroupList) do
		local name = group.displayLabel or ""
		if not groups[name] then
			groups[name] = index
			names[#names + 1] = name
		end
	end
	for _, skill in ipairs(lib.request.profile.skills) do
		if not groups[skill.name] then
			lib.fail("The character has no skill called '" .. skill.name .. "'. It has: " .. table.concat(names, ", "))
		end
	end
	return groups
end

-- The group of a skill, which PoB2 names after its gems with the skill first. The one with the most gems, if there are more.
function lib.findSkill(name)
	local at, found
	for index, group in ipairs(build.skillsTab.socketGroupList) do
		local label = group.displayLabel or ""
		if (label == name or label:sub(1, #name + 1) == name .. ",") and (not found or #group.gemList > #found.gemList) then
			at, found = index, group
		end
	end
	return at, found
end

-- GGG lists a skill from an item at the item's highest level. The game gives the level your own level allows.
local function capSkillLevels()
	for _, group in ipairs(build.skillsTab.socketGroupList) do
		for _, gem in ipairs(group.gemList) do
			local effect = gem.gemData and gem.gemData.grantedEffect or gem.grantedEffect
			while effect and not effect.support and gem.level > 1 and effect.levels[gem.level] and (effect.levels[gem.level].levelRequirement or 0) > build.characterLevel do
				gem.level = gem.level - 1
			end
		end
	end
end

-- Two ways to a node can be equally short. PoB2 takes the first it meets, in an order that differs from one Lua to the next.
-- In the order of their numbers it's the same way every time, here and in the browser.
local function alwaysTheSameWay()
	local PassiveSpec = common.classes.PassiveSpec
	local buildPaths, findPath = PassiveSpec.BuildNodePathsToRootNodes, PassiveSpec.GetAllocationPath
	local function byNumber(a, b) return a.id < b.id end
	function PassiveSpec:BuildNodePathsToRootNodes(roots)
		if not self.linksInOrder then
			for _, node in pairs(self.nodes) do table.sort(node.linked, byNumber) end
			self.linksInOrder = true
		end
		table.sort(roots, byNumber)
		return buildPaths(self, roots)
	end
	function PassiveSpec:GetAllocationPath(...)
		local mine, list = self.allocNodes, {}
		for _, node in pairs(mine) do list[#list + 1] = node end
		table.sort(list, byNumber)
		self.allocNodes = list
		local ok, path = pcall(findPath, self, ...)
		self.allocNodes = mine
		if not ok then error(path, 0) end
		return path
	end
end

-- Opens what GGG says about a character.
local function openImport(character)
	__mainObject__.main:SetMode("BUILD", false, character.name)
	runCallback("OnFrame")
	build.importTab:ImportPassiveTreeAndJewels(character)
	build.importTab:ImportItemsAndSkills(character)
end

-- PoB2 has no gem for a skill an item grants, like Eternal Screams, so its import skips that skill with its supports. The group
-- PoB2 makes for the item once it calculates gets them.
local function supportItemSkills(character)
	local added = false
	for _, entry in ipairs(character.skills or {}) do
		local name = entry.typeLine or ""
		for _, group in ipairs(build.data.gemForBaseName[name:lower()] and {} or build.skillsTab.socketGroupList) do
			local first = group.gemList[1]
			local effect = first and (first.grantedEffect or first.gemData and first.gemData.grantedEffect)
			if #group.gemList == 1 and (group.source or ""):find("^Item") and effect and effect.name == name then
				for _, support in ipairs(entry.socketedItems or {}) do
					local id = support.support and build.data.gemForBaseName[(support.typeLine .. " Support"):lower()]
					if id then
						group.gemList[#group.gemList + 1] = { level = 20, quality = 0, enabled = true, enableGlobal1 = true, enableGlobal2 = true, count = 1, gemId = id, support = true }
						added = true
					end
				end
				build.skillsTab:ProcessSocketGroup(group)
			end
		end
	end
	return added
end

-- Opens a PoB2 code, which is a build the way PoB2 saves it.
local function openCode(text)
	loadBuildFromXML(dofile(os.getenv("POE2_LUA") .. "/rewards.lua").asNodes(text))
	if not build.spec then lib.fail("PoB2 can't open this code.") end
	for _, group in ipairs(build.skillsTab.socketGroupList) do
		-- Skills go by their own name here, not by one that was typed in PoB2.
		group.label = ""
		-- PoB2 makes the groups for thorns and explosions without room for supports, and a code forgets that.
		if group.source == "Thorns" or group.source == "Explode" then group.noSupports = true end
	end
end

function lib.loadCharacter()
	dofile(os.getenv("POE2_LUA") .. "/gaps.lua").fill()
	if lib.request.code then
		openCode(lib.request.code)
	else
		lib.import = lib.readJson(lib.request.character).character
		openImport(lib.import)
	end
	alwaysTheSameWay()
	capSkillLevels()
	for option, value in pairs(lib.request.profile.pob_config) do
		build.configTab.input[option] = value
	end
	build.configTab:BuildModList()
	lib.refresh()
	if lib.import and supportItemSkills(lib.import) then lib.refresh() end
	lib.skillGroups = findSkillGroups()
	-- A code says which skill the build is about, and an import doesn't.
	if lib.request.main then build.mainSocketGroup = lib.findSkill(lib.request.main) or build.mainSocketGroup end
end

-- Calls visit(name, calculate, output) with each of the profile's skills as the main skill.
function lib.eachSkill(visit)
	for _, skill in ipairs(lib.request.profile.skills) do
		build.mainSocketGroup = lib.skillGroups[skill.name]
		lib.refresh()
		local calculate, output = build.calcsTab:GetMiscCalculator()
		visit(skill.name, calculate, output)
	end
end

function lib.damage(output)
	return output[lib.request.profile.metric] or 0
end

function lib.percent(new, old)
	if not old or old == 0 then
		return 0
	end
	return (new / old - 1) * 100
end

-- Everything the commands compare, for the character as it is right now.
function lib.measure()
	local result = { damage = {}, hit = {} }
	lib.eachSkill(function(name, _, output)
		result.damage[name] = lib.damage(output)
		result.hit[name] = output.AccuracyHitChance
		result.stats = {
			Life = output.Life, EnergyShield = output.EnergyShield, Mana = output.Mana,
			Evasion = output.Evasion, Armour = output.Armour, EffectiveHealth = output.TotalEHP,
		}
		result.resistances = {
			Fire = output.FireResist, Cold = output.ColdResist,
			Lightning = output.LightningResist, Chaos = output.ChaosResist,
		}
		result.attributes = {
			Str = { has = output.Str, needs = output.ReqStr },
			Dex = { has = output.Dex, needs = output.ReqDex },
			Int = { has = output.Int, needs = output.ReqInt },
		}
	end)
	return result
end

return lib
