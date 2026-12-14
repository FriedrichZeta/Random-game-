--!strict
-- Tuning values ported from the web game (src/game/core/balance.js, BALANCE.metro).
-- A plain table: it requires nothing, so Lune specs and pure Logic modules can take it
-- as an argument.
--
-- Distances below are in metres, exactly as in the web game. Roblox uses studs:
-- 1 m = STUDS_PER_M studs. The conversion is applied here once, in `studs`; engine
-- code reads distances from `Balance.studs`, never multiplying by hand.

local STUDS_PER_M = 3.5

local Balance = {
	STUDS_PER_M = STUDS_PER_M,

	-- deliveries: pay = round(base + perM * metres)
	job = { base = 25, perM = 0.5 },

	-- busted fine = stars * perStar + flat
	police = { perStar = 60, flat = 40 },

	-- street crime (web game units: metres, seconds, coins, health)
	crime = {
		hp = 60,
		hsMul = 2,
		copHp = 80,
		bodyT = 30,
		loot = { 40, 145 },
		rich = { 200, 410 },
		richP = 1 / 6,
		copLoot = { 20, 60 },
		pileT = 60,
		pickR = 1.2,
		heatKill = 60,
		heatCop = 60,
		copKillMin = 180,
		footStars = 3,
		footMax = 6,
		stopR = 25,
		shootR = 18,
		dmg = { 0, 0, 0, 8, 6, 6 }, -- indexed by stars (index 1 = 0 stars)
		acc = { 0, 0, 0, 0.45, 0.4, 0.4 }, -- indexed by stars (index 1 = 0 stars)
		wasted = { share = 0.2, cap = 5000, min = 100 },
	},

	-- wanted heat needed for 1..5 stars, and the heat ceiling
	POL_H = { 12, 45, 100, 180, 280 },
	POL_MAX = 340,

	-- crime distances converted to studs
	studs = {
		pickR = 1.2 * STUDS_PER_M,
		stopR = 25 * STUDS_PER_M,
		shootR = 18 * STUDS_PER_M,
	},
}

return Balance
