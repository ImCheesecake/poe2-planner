-- PoB2 shortens the names of its numbers to fit narrow columns. Here they are written out.
local WORDS = {
	["Anc."] = "Ancestral", ["Ail."] = "Ailment", ["Ch."] = "Chance", ["Deton."] = "Detonation", ["Dist."] = "Distance",
	["Dmg"] = "Damage", ["Dur."] = "Duration", ["Eff."] = "Effective", ["Ele"] = "Elemental", ["ES"] = "Energy Shield", ["Avg"] = "Average",
	["inc."] = "including", ["Inc"] = "Increased", ["Light."] = "Lightning", ["Mit."] = "Mitigated", ["Mult."] = "Multiplier",
	["Phys"] = "Physical", ["Prevent."] = "Prevention", ["Proj"] = "Projectile", ["Reduct"] = "Reduction", ["Rejuv."] = "Rejuvenation",
	["Res"] = "Resistance", ["Sust."] = "Sustained", ["Thresh."] = "Threshold", ["Trigg."] = "Trigger", ["Uncap."] = "Uncapped",
	["Weap."] = "Weapon",
}
-- Names a single word can't mend: Light is Lightning here and light in Light Radius, and Net and Power don't say of what.
local NAMES = {
	["Light Recoup"] = "Lightning Recoup", ["Net Max."] = "Net Recoup Max", ["Net Avg."] = "Net Recoup Average",
	["Endurance"] = "Endurance Charges", ["Frenzy"] = "Frenzy Charges", ["Power"] = "Power Charges",
	["Movement Speed Modifier"] = "Movement Speed",
}

local function word(text)
	local bare = text:gsub("%.$", "")
	return WORDS[text] or WORDS[bare] or bare
end

return function(name)
	if NAMES[name] then return NAMES[name] end
	return (name:gsub("^%%Inc", "%% Inc"):gsub(" %%$", ""):gsub("[%a][%w]*%.?", word))
end
