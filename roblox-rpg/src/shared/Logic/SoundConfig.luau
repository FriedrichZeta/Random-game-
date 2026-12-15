--!strict
-- Every game sound (sound note). The files are in assets/sfx/<name>.mp3; tools/upload_sfx.sh uploads them and
-- writes each asset id into the `id = ...` of its line below, so keep each entry on one line in this exact form:
--	<name> = { id = <digits>, ...
-- A sound whose id is 0 is skipped silently, so the game runs before the upload.
--
--   volume   Sound.Volume
--   vary     random pitch, as a fraction either way (0.08 = 92% to 108% speed)
--   loop     loops (the two ambience beds)
--   spatial  plays from a point in the world (3D); otherwise flat on the client (UI, ambience, your own pickups)
--   voices   how many copies can overlap (each is made once, when the client starts)
--   range    studs at which a 3D sound has faded out (RollOffMaxDistance)
local SoundConfig = {}

export type Sound = {
	id: number,
	volume: number,
	vary: number,
	loop: boolean,
	spatial: boolean,
	voices: number,
	range: number,
}

-- stylua: ignore start
local SOUNDS: { [string]: Sound } = {
	sword_swing = { id = 118828071189152, volume = 0.5, vary = 0.08, loop = false, spatial = true, voices = 6, range = 70 },
	sword_hit = { id = 81727663562612, volume = 0.7, vary = 0.08, loop = false, spatial = true, voices = 6, range = 80 },
	dagger_swing = { id = 107185183794754, volume = 0.45, vary = 0.1, loop = false, spatial = true, voices = 6, range = 60 },
	axe_swing = { id = 102815736375849, volume = 0.6, vary = 0.06, loop = false, spatial = true, voices = 6, range = 80 },
	axe_hit = { id = 113965801026565, volume = 0.8, vary = 0.06, loop = false, spatial = true, voices = 6, range = 90 },
	dodge = { id = 79787763267216, volume = 0.5, vary = 0.1, loop = false, spatial = true, voices = 4, range = 60 },
	skill_whirlwind = { id = 126135941395533, volume = 0.75, vary = 0.04, loop = false, spatial = true, voices = 3, range = 100 },
	skill_lunge = { id = 76530022596066, volume = 0.75, vary = 0.04, loop = false, spatial = true, voices = 3, range = 100 },
	skill_ground_slam = { id = 99661151054037, volume = 0.9, vary = 0.04, loop = false, spatial = true, voices = 3, range = 130 },
	enemy_hurt = { id = 102778550771671, volume = 0.6, vary = 0.12, loop = false, spatial = true, voices = 6, range = 80 },
	enemy_death = { id = 129091076260139, volume = 0.7, vary = 0.1, loop = false, spatial = true, voices = 4, range = 100 },
	level_up = { id = 111590225874394, volume = 0.8, vary = 0, loop = false, spatial = true, voices = 2, range = 120 },
	arrow_shoot = { id = 139030696836844, volume = 0.55, vary = 0.1, loop = false, spatial = true, voices = 8, range = 100 },
	arrow_hit = { id = 92765143728354, volume = 0.6, vary = 0.1, loop = false, spatial = true, voices = 8, range = 80 },
	potion_drink = { id = 109846036970117, volume = 0.6, vary = 0.05, loop = false, spatial = false, voices = 1, range = 0 },
	coin_pickup = { id = 107419416790121, volume = 0.5, vary = 0.08, loop = false, spatial = false, voices = 3, range = 0 },
	ui_click = { id = 113541257352161, volume = 0.4, vary = 0.04, loop = false, spatial = false, voices = 3, range = 0 },
	shop_buy = { id = 85911701517473, volume = 0.6, vary = 0.03, loop = false, spatial = false, voices = 2, range = 0 },
	ambience_town = { id = 105841233557777, volume = 0.35, vary = 0, loop = true, spatial = false, voices = 1, range = 0 },
	ambience_arena = { id = 129365231064584, volume = 0.3, vary = 0, loop = true, spatial = false, voices = 1, range = 0 },
}
-- stylua: ignore end
SoundConfig.SOUNDS = SOUNDS

SoundConfig.MIN_DISTANCE = 8 -- a 3D sound is at full volume within this many studs
SoundConfig.FADE = 1.5 -- seconds to cross-fade the ambience beds
SoundConfig.TOWN_EDGE = 4 -- studs past the town walls before the arena bed takes over (no flicker at the gate)

-- weapon id -> its swing and hit (the dagger's hit is the sword's)
local SWING = { Sword = "sword_swing", Dagger = "dagger_swing", Axe = "axe_swing" }
local HIT = { Sword = "sword_hit", Dagger = "sword_hit", Axe = "axe_hit" }
-- skill id -> its sound
local SKILL = { Whirlwind = "skill_whirlwind", Lunge = "skill_lunge", Slam = "skill_ground_slam" }

function SoundConfig.get(name: string): Sound?
	return SOUNDS[name]
end

-- "rbxassetid://<id>", or nil while the sound has no id yet (or is unknown): the caller then plays nothing.
function SoundConfig.assetId(name: string): string?
	local s = SOUNDS[name]
	if not s or s.id <= 0 or s.id ~= math.floor(s.id) then
		return nil
	end
	return "rbxassetid://" .. string.format("%d", s.id)
end

-- PlaybackSpeed for one play, from a random number r in [0, 1).
function SoundConfig.speed(name: string, r: number): number
	local s = SOUNDS[name]
	if not s then
		return 1
	end
	return 1 + (math.clamp(r, 0, 1) * 2 - 1) * s.vary
end

function SoundConfig.swing(weaponId: any): string
	return SWING[weaponId] or "sword_swing"
end

function SoundConfig.hit(weaponId: any): string
	return HIT[weaponId] or "sword_hit"
end

function SoundConfig.skill(skillId: any): string?
	return SKILL[skillId]
end

-- Which ambience bed fits a position: "town" inside the town rect (TownLayout.RECT), "arena" outside it.
-- `current` adds hysteresis: once in town you stay "town" until TOWN_EDGE studs past the wall.
function SoundConfig.zone(x: number, z: number, rect: { x1: number, x2: number, z1: number, z2: number }, current: string?): string
	local g = if current == "town" then SoundConfig.TOWN_EDGE else 0
	if x >= rect.x1 - g and x <= rect.x2 + g and z >= rect.z1 - g and z <= rect.z2 + g then
		return "town"
	end
	return "arena"
end

function SoundConfig.bed(zone: string): string
	return if zone == "town" then "ambience_town" else "ambience_arena"
end

-- Every sound name, sorted (the upload order and the tests).
function SoundConfig.names(): { string }
	local out = {}
	for name in SOUNDS do
		table.insert(out, name)
	end
	table.sort(out)
	return out
end

return SoundConfig
