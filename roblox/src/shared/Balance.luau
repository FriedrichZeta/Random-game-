--!strict
-- Tuning values ported from the web game (src/game/core/balance.js, BALANCE.metro).
-- A plain table: it requires nothing, so Lune specs and pure Logic modules can take it
-- as an argument.
--
-- Distances below are in metres, exactly as in the web game. Roblox uses studs:
-- 1 m = STUDS_PER_M studs. The conversion is applied here once, in `studs`; engine
-- code reads distances from `Balance.studs`, never multiplying by hand.

local STUDS_PER_M = 3.5

-- street crime (web game units: metres, seconds, coins, health)
local crime = {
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
	pileMax = 24, -- coin piles alive at once (oldest goes first)
	walkers = 24, -- townsfolk out on the street
	walkersBusy = 12, -- townsfolk when 4 or more players are in (phones)
	refill = 4, -- seconds between refill walkers
	refillMin = 40, -- a refill walker spawns at least this far from every player
	carKill = 9, -- m/s: a car hitting a walker faster than this kills them
	heatKill = 60,
	heatCop = 60,
	copKillMin = 180,
	footStars = 3,
	footMax = 6,
	perCar = 2, -- officers per police car (from footStars)
	stopR = 25,
	shootR = 18,
	burst = { 3, 5 }, -- shots per cop burst
	shotGap = 0.12, -- s between shots in a burst
	burstGap = { 0.9, 1.4 }, -- s between bursts
	dmg = { 0, 0, 0, 8, 6, 6 }, -- indexed by stars (index 1 = 0 stars)
	acc = { 0, 0, 0, 0.45, 0.4, 0.4 }, -- indexed by stars (index 1 = 0 stars)
	wasted = { share = 0.2, cap = 5000, min = 100 },
}

local Balance = {
	STUDS_PER_M = STUDS_PER_M,

	-- coins a brand-new player starts with (web game metro.start)
	startCoins = 500,

	-- deliveries: pay = round(base + perM * metres). A drop is at least minM away,
	-- the job lasts limitS seconds, arriving means within reachStuds of the drop, and
	-- a friend in the passenger seat gets passengerShare of the pay on top (co-op).
	job = {
		base = 25,
		perM = 0.5,
		minM = 120,
		limitS = 240,
		reachStuds = 15,
		passengerShare = 0.5,
		minTripK = 0.6, -- a delivery faster than 0.6 x (straight line at top speed) is refused
		rideShare = 0.6, -- a friend earns the bonus seated for 60% of the trip
	},

	-- cars (plan Task 6): top speed in studs/s, a car point's reach for the Car
	-- button, and how long an empty car whose owner left or died stays
	car = { topSpeed = 90, pointReach = 20, abandonS = 60 },

	-- busted fine = stars * perStar + flat. Wanted heat decays `decay` a second once
	-- no cop has seen a player for `coolS` s; `seenR` (studs) is how far a cop sees.
	-- Busted: a cop within `bustR` studs of a player on foot for `bustS` s, at 1 to
	-- 2 stars. At most `maxCars` manned police cars on the server (phones), and
	-- `hardCars` in all counting crewless wrecks.
	police = {
		perStar = 60,
		flat = 40,
		decay = 6,
		coolS = 10,
		seenR = 150,
		bustR = 6,
		bustS = 2,
		maxCars = 3, -- manned police cars
		hardCars = 5, -- all police cars, crewless wrecks included
	},

	-- street crime (web game units: metres, seconds, coins, health)
	crime = crime,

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

	-- crime distances converted to studs (derived from crime, never typed twice)
	studs = {
		pickR = crime.pickR * STUDS_PER_M,
		stopR = crime.stopR * STUDS_PER_M,
		shootR = crime.shootR * STUDS_PER_M,
		refillMin = crime.refillMin * STUDS_PER_M,
		carKill = crime.carKill * STUDS_PER_M, -- studs/s
	},
}

return Balance
