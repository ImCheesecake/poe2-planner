-- Damage that supports give and PoB2 0.26.0 doesn't read. The key is the game's name for the stat, the value is what it does
-- in PoB2's words. Left out: what depends on a count nobody can know, like a bonus per trap or per metre.
local function mod(name, type, flags, keywords, ...)
	return { name = name, type = type, flags = flags or 0, keywordFlags = keywords or 0, ... }
end
local function you(name) return { type = "Condition", var = name } end
local function enemy(name) return { type = "ActorCondition", actor = "enemy", var = name } end
-- A buff helps all your skills, a debuff lets the enemy take more from all of them.
local function buff(name) return { type = "GlobalEffect", effectType = "Buff", effectName = name } end
local function debuff(name) return { type = "GlobalEffect", effectType = "Debuff", effectName = name } end

return {
	-- always
	["support_combo_finisher_damage_+%_final"] = { mod("Damage", "MORE") },
	["support_meginord_damage_+%_final"] = { mod("Damage", "MORE") },
	["support_long_fuse_detonation_damage_+%_final"] = { mod("Damage", "MORE") },
	["support_attack_skills_elemental_damage_+%_final"] = { mod("ElementalDamage", "MORE", ModFlag.Attack) },
	["support_chain_reaction_damage_+%_final"] = { mod("Damage", "MORE", 0, KeywordFlag.Trap) },
	["support_stronger_ignites_hit_damage_+%_final"] = { mod("Damage", "MORE", ModFlag.Hit) },
	["support_stronger_ignites_ignite_effect_+%_final"] = { mod("AilmentMagnitude", "MORE", 0, KeywordFlag.Ignite) },
	-- what the enemy takes
	["pinned_enemies_have_physical_damage_taken_+%"] = { mod("PhysicalDamageTaken", "INC", 0, 0, debuff("Sitting Duck"), you("Pinned")) },
	["support_physical_damage_taken_while_bleeding_+%"] = { mod("PhysicalDamageTaken", "INC", 0, 0, debuff("Open Wound"), you("Bleeding")) },
	["jagged_ground_enemy_damage_taken_+%"] = { mod("DamageTaken", "INC", 0, 0, debuff("Unstable Ground"), you("OnJaggedGround")) },
	["support_demolisher_physical_damage_taken_+%_on_fully_armour_breaking_up_to_20%"] = { mod("PhysicalDamageTaken", "INC", 0, 0, debuff("Uruk's Smelting"), you("ArmourFullyBroken")), mult = 4 },
	["fully_broken_armour_and_sundered_armour_you_inflict_also_applies_to_cold_damage"] = { { name = "ArmourBreakColdDamageTaken", type = "FLAG", value = true, flags = 0, keywordFlags = 0, buff("Brittle Armour") } },
	-- buffs you get
	["support_fury_buff_grant_%_added_physical_damage"] = { mod("DamageGainAsPhysical", "BASE", 0, 0, buff("Overpowering Fury"), you("HeavyStunnedEnemyRecently")) },
	["support_stunning_magic_grant_spell_damage_+%_final_buff_on_heavy_stunning"] = { mod("Damage", "MORE", ModFlag.Spell, 0, buff("Practical Magic"), you("HeavyStunnedEnemyRecently")) },
	["support_thrill_of_the_kill_buff_grant_%_added_lightning_damage"] = { mod("DamageGainAsLightning", "BASE", 0, 0, buff("Thrill of the Kill"), you("CulledShockedEnemyRecently")) },
	["support_overflowing_channel_damage_+%_final"] = { mod("Damage", "MORE", 0, 0, buff("Overchannel"), you("ChannelledRecently")) },
	-- while something is true
	["support_chaos_damage_+%_final_if_corpse_consumed_on_use"] = { mod("ChaosDamage", "MORE", 0, 0, you("ConsumedCorpseRecently")) },
	["support_chaos_damage_+%_final_per_corpse_consumed_on_use"] = { mod("ChaosDamage", "MORE", 0, 0, you("ConsumedCorpseRecently")), mult = 10 },
	["support_infusion_inhibitor_damage_+%_final_if_you_have_infusion"] = { mod("Damage", "MORE", 0, 0, you("HasInfusion")) },
	["support_cold_inhibitor_fire_and_lightning_damage_+%_final_if_you_have_a_cold_infusion"] = { mod("FireDamage", "MORE", 0, 0, you("HasInfusion")), mod("LightningDamage", "MORE", 0, 0, you("HasInfusion")) },
	["support_fire_inhibitor_cold_and_lightning_damage_+%_final_if_you_have_a_fire_infusion"] = { mod("ColdDamage", "MORE", 0, 0, you("HasInfusion")), mod("LightningDamage", "MORE", 0, 0, you("HasInfusion")) },
	["support_lightning_inhibitor_fire_and_cold_damage_+%_final_if_you_have_a_lightning_infusion"] = { mod("FireDamage", "MORE", 0, 0, you("HasInfusion")), mod("ColdDamage", "MORE", 0, 0, you("HasInfusion")) },
	["support_called_shots_projectile_damage_+%_final_when_matching_direction"] = { mod("Damage", "MORE", ModFlag.Projectile, 0, you("ShotInDirection")) },
	["support_max_attack_damage_+%_final_if_current_poise_is_nonzero"] = { mod("Damage", "MORE", ModFlag.Attack, 0, you("HasStunBuildup")) },
	["support_uhtreds_chalice_damage_+%_final_if_used_life_flask_in_past_8_seconds"] = { mod("Damage", "MORE", 0, 0, you("UsedLifeFlaskInPast8Sec")) },
}
