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

	-- coins a brand-new player starts with (web game metro.start)
	startCoins = 500,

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

	-- Metro city grid, in studs (look notes 1.1): 6 x 6 blocks, slab 144 with a
	-- 12-stud sidewalk ring, 40-stud roads, so pitch 184 and the city 1144 square.
	city = { blocks = 6, slab = 144, sidewalk = 12, road = 40 },

	-- Day-night cycle (plan Task 2): 16 minutes, 8 of day (lights off) and 8 of night
	-- (lights on). Lights are on when ClockTime >= onAt or < offAt (look notes 4.3).
	-- A new server starts at startClock (dusk).
	dayNight = { dayS = 480, nightS = 480, onAt = 18.6, offAt = 5.6, startClock = 16.8 },

	-- crime distances converted to studs
	studs = {
		pickR = 1.2 * STUDS_PER_M,
		stopR = 25 * STUDS_PER_M,
		shootR = 18 * STUDS_PER_M,
	},
}

return Balance
