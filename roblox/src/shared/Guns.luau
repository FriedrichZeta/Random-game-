-- Plain data for the 8 chest weapons (no Roblox APIs, so Lune can test it). Every number
-- comes from docs/superpowers/specs/2026-12-15-zombie-ruins-guns-look.md (sections 2, 3,
-- 4 and 5). GunLogic works on these tables; GunModelData holds the model part tables.
--
-- Names are exactly the ChestLogic weapon names. Ids are used in code and file names.

export type Recoil = { kick: number, yawJ: number, rise: number, tau: number, cap: number }
export type HandKick = { back: number, up: number, T: number }
export type Flash = {
	core: number,
	h: number,
	len: number,
	life: number,
	lightRange: number,
	lightBrightness: number,
	plasma: boolean,
}
export type Tracer = { len: number?, width: number?, speed: number? }
export type Sounds = { shot: string, reload: string, empty: string, equip: string, ownVolume: number, ownVoices: number }
export type RocketStats = {
	speed: number,
	armDistance: number,
	nearScale: number,
	radius: number,
	splash: number,
	edgeFalloff: number,
	direct: number,
	selfFraction: number,
	selfCap: number,
	fuse: number,
	maxAlive: number,
}
export type Falloff = { full: number, far: number, minFraction: number, pelletsDrawn: number }

export type Gun = {
	id: string,
	name: string,
	damage: number, -- per pellet for the shotgun
	headMult: number,
	rate: number, -- shots per second
	interval: number, -- minimum seconds between shots
	auto: boolean,
	mag: number,
	reserve: number,
	reload: number, -- seconds (shotgun: the whole fill from empty)
	range: number,
	spread: number, -- half angle of the aim cone, degrees
	moveBloom: number, -- degrees added at full walking speed (and again in the air)
	pellets: number,
	recoil: Recoil,
	handKick: HandKick,
	flash: Flash,
	tracer: Tracer,
	casing: string, -- "none" | "shot" | "everyOther" | "pump" | "bolt" | "reload"
	sounds: Sounds,
	falloff: Falloff?,
	rocket: RocketStats?,
	reloadShell: { open: number, perShell: number, pump: number }?,
}

local Guns: { [string]: any } = {}

Guns.ORDER = { "pistol", "revolver", "smg", "shotgun", "ar", "sniper", "plasma", "rocket" }
Guns.WALK_SPEED = 16 -- the speed the move bloom is scaled against

Guns.pistol = {
	id = "pistol",
	name = "Pistol",
	damage = 24,
	headMult = 2.0,
	rate = 4.0,
	interval = 0.25,
	auto = false,
	mag = 12,
	reserve = 120,
	reload = 1.3,
	range = 150,
	spread = 1.0,
	moveBloom = 1.0,
	pellets = 1,
	recoil = { kick = 1.5, yawJ = 0.4, rise = 0.035, tau = 0.09, cap = 3.0 },
	handKick = { back = 0.12, up = 7, T = 0.12 },
	flash = { core = 0.30, h = 0.32, len = 0.55, life = 0.050, lightRange = 9, lightBrightness = 3.0, plasma = false },
	tracer = { len = 4, width = 0.08, speed = 450 },
	casing = "shot",
	sounds = {
		shot = "pistol_shot",
		reload = "reload_pistol",
		empty = "empty_click",
		equip = "equip_light",
		ownVolume = 0.8,
		ownVoices = 3,
	},
}

Guns.revolver = {
	id = "revolver",
	name = "Revolver",
	damage = 58,
	headMult = 2.0,
	rate = 1.6,
	interval = 0.625,
	auto = false,
	mag = 6,
	reserve = 42,
	reload = 2.6,
	range = 220,
	spread = 0.5,
	moveBloom = 1.0,
	pellets = 1,
	recoil = { kick = 4.0, yawJ = 0.8, rise = 0.040, tau = 0.20, cap = 6.0 },
	handKick = { back = 0.20, up = 14, T = 0.30 },
	flash = { core = 0.40, h = 0.50, len = 0.90, life = 0.060, lightRange = 12, lightBrightness = 4.0, plasma = false },
	tracer = { len = 5, width = 0.09, speed = 520 },
	casing = "reload",
	sounds = {
		shot = "revolver_shot",
		reload = "reload_revolver",
		empty = "empty_click",
		equip = "equip_light",
		ownVolume = 0.85,
		ownVoices = 2,
	},
}

Guns.smg = {
	id = "smg",
	name = "SMG",
	damage = 15,
	headMult = 1.5,
	rate = 14,
	interval = 1 / 14,
	auto = true,
	mag = 32,
	reserve = 192,
	reload = 1.7,
	range = 120,
	spread = 2.0,
	moveBloom = 2.0,
	pellets = 1,
	recoil = { kick = 0.55, yawJ = 0.35, rise = 0.025, tau = 0.10, cap = 3.5 },
	handKick = { back = 0.06, up = 2, T = 0.06 },
	flash = { core = 0.30, h = 0.30, len = 0.50, life = 0.035, lightRange = 8, lightBrightness = 2.5, plasma = false },
	tracer = { len = 4, width = 0.07, speed = 520 },
	casing = "everyOther",
	sounds = {
		shot = "smg_shot",
		reload = "reload_smg",
		empty = "empty_click",
		equip = "equip_light",
		ownVolume = 0.65,
		ownVoices = 5,
	},
}

Guns.shotgun = {
	id = "shotgun",
	name = "Shotgun",
	damage = 12,
	headMult = 1.5,
	rate = 1.1,
	interval = 0.90,
	auto = false,
	mag = 6,
	reserve = 42,
	reload = 3.2,
	range = 60,
	spread = 5.0,
	moveBloom = 1.0,
	pellets = 8,
	recoil = { kick = 5.0, yawJ = 0.6, rise = 0.040, tau = 0.25, cap = 7.0 },
	handKick = { back = 0.30, up = 12, T = 0.35 },
	flash = { core = 0.55, h = 0.60, len = 1.10, life = 0.070, lightRange = 14, lightBrightness = 4.5, plasma = false },
	tracer = { len = 3, width = 0.06, speed = 380 },
	casing = "pump",
	falloff = { full = 20, far = 60, minFraction = 0.35, pelletsDrawn = 4 },
	-- 0.4 s to open, 0.38 s per shell, 0.5 s to pump: 3.18 s from empty, rounded to 3.2
	reloadShell = { open = 0.4, perShell = 0.38, pump = 0.5 },
	sounds = {
		shot = "shotgun_shot",
		reload = "reload_shotgun",
		empty = "empty_click",
		equip = "equip_heavy",
		ownVolume = 0.9,
		ownVoices = 2,
	},
}

Guns.ar = {
	id = "ar",
	name = "Assault Rifle",
	damage = 22,
	headMult = 2.0,
	rate = 10,
	interval = 0.100,
	auto = true,
	mag = 30,
	reserve = 240,
	reload = 2.0,
	range = 250,
	spread = 1.0,
	moveBloom = 1.6,
	pellets = 1,
	recoil = { kick = 0.75, yawJ = 0.30, rise = 0.030, tau = 0.10, cap = 3.5 },
	handKick = { back = 0.08, up = 2.5, T = 0.07 },
	flash = { core = 0.38, h = 0.42, len = 0.80, life = 0.035, lightRange = 12, lightBrightness = 4.0, plasma = false },
	tracer = { len = 6, width = 0.09, speed = 600 },
	casing = "everyOther",
	sounds = {
		shot = "ar_shot",
		reload = "reload_ar",
		empty = "empty_click",
		equip = "equip_heavy",
		ownVolume = 0.7,
		ownVoices = 5,
	},
}

Guns.sniper = {
	id = "sniper",
	name = "Sniper Rifle",
	damage = 135,
	headMult = 2.5,
	rate = 0.8,
	interval = 1.25,
	auto = false,
	mag = 5,
	reserve = 30,
	reload = 3.0,
	range = 600,
	spread = 0.05,
	moveBloom = 4.0,
	pellets = 1,
	recoil = { kick = 6.0, yawJ = 0.5, rise = 0.050, tau = 0.30, cap = 8.0 },
	handKick = { back = 0.35, up = 10, T = 0.45 },
	flash = { core = 0.45, h = 0.50, len = 1.40, life = 0.060, lightRange = 14, lightBrightness = 4.5, plasma = false },
	tracer = { len = 10, width = 0.11, speed = 900 },
	casing = "bolt",
	sounds = {
		shot = "sniper_shot",
		reload = "reload_sniper",
		empty = "empty_click",
		equip = "equip_heavy",
		ownVolume = 1.0,
		ownVoices = 2,
	},
}

Guns.plasma = {
	id = "plasma",
	name = "Plasma Gun",
	damage = 34,
	headMult = 1.5,
	rate = 6,
	interval = 1 / 6,
	auto = true,
	mag = 40,
	reserve = 200,
	reload = 2.2,
	range = 180,
	spread = 0.7,
	moveBloom = 1.2,
	pellets = 1,
	recoil = { kick = 0.50, yawJ = 0.25, rise = 0.030, tau = 0.09, cap = 2.5 },
	handKick = { back = 0.05, up = 1.5, T = 0.08 },
	flash = { core = 0.50, h = 0.50, len = 0.70, life = 0.080, lightRange = 12, lightBrightness = 3.5, plasma = true },
	tracer = { len = 3, width = 0.28, speed = 260 }, -- the cosmetic bolt, spec 5.3
	casing = "none",
	sounds = {
		shot = "plasma_shot",
		reload = "reload_plasma",
		empty = "empty_click",
		equip = "equip_plasma",
		ownVolume = 0.7,
		ownVoices = 3,
	},
}

Guns.rocket = {
	id = "rocket",
	name = "Rocket Launcher",
	damage = 160, -- direct hit
	headMult = 1.0, -- no headshot
	rate = 0.36,
	interval = 0.50, -- the minimum; the real pace is the 2.8 s reload
	auto = false,
	mag = 1,
	reserve = 8,
	reload = 2.8,
	range = 390, -- flight, studs
	spread = 0.0,
	moveBloom = 0,
	pellets = 1,
	recoil = { kick = 7.0, yawJ = 1.0, rise = 0.050, tau = 0.35, cap = 9.0 },
	handKick = { back = 0.45, up = 9, T = 0.50 },
	flash = { core = 0.80, h = 0.90, len = 1.60, life = 0.080, lightRange = 20, lightBrightness = 5.0, plasma = false },
	tracer = {}, -- none: the rocket is the visual
	casing = "none",
	rocket = {
		speed = 140,
		armDistance = 6,
		nearScale = 0.5, -- splash scale (and no self damage) before it is armed
		radius = 14,
		splash = 140,
		edgeFalloff = 0.75, -- splash = 140 * (1 - 0.75 * d / 14)
		direct = 160,
		selfFraction = 0.30,
		selfCap = 40,
		fuse = 2.8,
		maxAlive = 8,
	},
	sounds = {
		shot = "rocket_launch",
		reload = "reload_rocket",
		empty = "empty_click",
		equip = "equip_heavy",
		ownVolume = 1.0,
		ownVoices = 1,
	},
}

-- Lookup by the exact chest weapon name.
Guns.byName = {} :: { [string]: Gun }
for _, id in Guns.ORDER do
	local g = Guns[id]
	Guns.byName[g.name] = g
end

return Guns
