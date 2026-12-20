-- What a flask gives back, with what your nodes and gear do to it. PoB2 only works this out for the card of an item, so
-- this follows AddItemTooltip in its ItemsTab.lua.
local flasks = {}
local SLOTS = { ["Flask 1"] = "Life", ["Flask 2"] = "Mana" }

local function recovery(item, kind, mods, output)
	local data, small = item.flaskData, kind:lower()
	if not data or not data[small .. "Base"] then return end
	local function more(...) return 1 + mods:Sum("INC", nil, ...) / 100 end
	local longer = more("FlaskDuration")
	local instant = math.min(1, (data.instantPerc + mods:Sum("BASE", nil, "FlaskInstantRecovery", kind .. "FlaskInstantRecovery")) / 100)
	local amount = data[small .. "Base"] * more("Flask" .. kind .. "Recovery") * mods:More(nil, "Flask" .. kind .. "Recovery") * (1 + mods:Sum("INC", { actor = "player" }, "FlaskEffect") / 100)
	local used = math.max(1, math.floor(data.chargesUsed * more("FlaskChargesUsed", kind .. "FlaskChargesUsed")))
	return amount * instant + amount * (1 - instant) * longer * (output[kind .. "RecoveryRateMod"] or 1),
		instant == 1 and 0 or data.duration * longer / more("FlaskRecoveryRate") / more("Flask" .. kind .. "RecoveryRate"),
		math.floor(data.chargesMax / used)
end

-- Adds LifeFlask, LifeFlaskTime, LifeFlaskUses and the same for mana to PoB2's output.
function flasks.add(output, override)
	for name, kind in pairs(SLOTS) do
		local item = build.itemsTab.items[build.itemsTab.slots[name].selItemId]
		if override and override.repSlotName == name then item = override.repItem end
		local key = kind .. "Flask"
		output[key], output[key .. "Time"], output[key .. "Uses"] = nil, nil, nil
		if item and output.mods then output[key], output[key .. "Time"], output[key .. "Uses"] = recovery(item, kind, output.mods, output) end
	end
	return output
end

-- PoB2 keeps your modifiers to itself, and whether it shows a skill by its average hit. The output gets a way to both.
function flasks.listen()
	local calcs = build.calcsTab.calcs
	local perform = calcs.perform
	calcs.perform = function(env, ...)
		perform(env, ...)
		env.player.output.mods = env.player.modDB
		env.player.output.isAverage = env.player.mainSkill.skillData.showAverage
	end
end

function flasks.isUsed(slotName)
	return slotName:find("^Flask") ~= nil or slotName:find("^Charm") ~= nil
end

return flasks
