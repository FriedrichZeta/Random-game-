--!strict
-- Gun stats. A plain table (requires nothing). dmg in health, rate in shots per
-- second, mag in rounds, reload in seconds, range in studs. `auto` guns keep firing
-- while the button is held.

export type Gun = {
	id: string,
	name: string,
	dmg: number,
	rate: number,
	mag: number,
	reload: number,
	range: number,
	auto: boolean,
}

local Guns = {
	pistol = { id = "pistol", name = "Pistol", dmg = 22, rate = 4, mag = 12, reload = 1.4, range = 300, auto = false },
	rifle = { id = "rifle", name = "Rifle", dmg = 18, rate = 9, mag = 30, reload = 2.0, range = 450, auto = true },
}

return Guns
