--!strict
-- Gun stats. A plain table (requires nothing). dmg in health, rate in shots per
-- second, mag in rounds, reload in seconds, range in studs. `auto` guns keep firing
-- while the button is held.
--
-- `fx` holds the client look and feel numbers from the gun polish notes
-- (docs/superpowers/specs/2026-12-14-roblox-gun-polish.md, sections 2 and 3.6).
-- Sound keys name entries of SoundIds.

export type GunFx = {
	-- 2.1 muzzle flash (studs; life in seconds)
	flashCore: number,
	flashH: number,
	flashLen: number,
	flashLife: number,
	lightRange: number,
	lightBrightness: number,
	-- 2.2 tracer streak
	tracerWidth1: number,
	streakLen: number,
	streakSpeed: number,
	-- 2.5 casing length
	casingLen: number,
	-- 2.6 camera recoil (degrees, seconds)
	kick: number,
	yawJ: number,
	rise: number,
	tau: number,
	cap: number,
	-- 2.7 hand kick (studs, degrees, seconds)
	handBack: number,
	handUp: number,
	handT: number,
	-- 3.6 sounds
	shotSound: string,
	reloadSound: string,
	shotVolume: number,
	shotVoices: number,
	speedLo: number,
	speedHi: number,
	maxDistance: number,
}

export type Gun = {
	id: string,
	name: string,
	dmg: number,
	rate: number,
	mag: number,
	reload: number,
	range: number,
	auto: boolean,
	fx: GunFx,
}

local Guns: { [string]: Gun } = {
	pistol = {
		id = "pistol",
		name = "Pistol",
		dmg = 22,
		rate = 4,
		mag = 12,
		reload = 1.4,
		range = 300,
		auto = false,
		fx = {
			flashCore = 0.30,
			flashH = 0.32,
			flashLen = 0.55,
			flashLife = 0.05,
			lightRange = 9,
			lightBrightness = 3,
			tracerWidth1 = 0.08,
			streakLen = 4,
			streakSpeed = 450,
			casingLen = 0.12,
			kick = 1.6,
			yawJ = 0.4,
			rise = 0.035,
			tau = 0.09,
			cap = 3,
			handBack = 0.12,
			handUp = 7,
			handT = 0.12,
			shotSound = "pistolShot",
			reloadSound = "reloadPistol",
			shotVolume = 0.8,
			shotVoices = 2,
			speedLo = 0.95,
			speedHi = 1.05,
			maxDistance = 300,
		},
	},
	rifle = {
		id = "rifle",
		name = "Rifle",
		dmg = 18,
		rate = 9,
		mag = 30,
		reload = 2.0,
		range = 450,
		auto = true,
		fx = {
			flashCore = 0.38,
			flashH = 0.42,
			flashLen = 0.80,
			flashLife = 0.035,
			lightRange = 12,
			lightBrightness = 4,
			tracerWidth1 = 0.09,
			streakLen = 6,
			streakSpeed = 600,
			casingLen = 0.18,
			kick = 0.75,
			yawJ = 0.3,
			rise = 0.03,
			tau = 0.10,
			cap = 3,
			handBack = 0.08,
			handUp = 2.5,
			handT = 0.07,
			shotSound = "rifleShot",
			reloadSound = "reloadRifle",
			shotVolume = 0.7,
			shotVoices = 4,
			speedLo = 0.97,
			speedHi = 1.03,
			maxDistance = 400,
		},
	},
}

return Guns
