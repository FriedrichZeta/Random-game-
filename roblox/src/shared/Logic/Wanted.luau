--!strict
-- Pure wanted-level rules (plan Task 7): one W per server. No Roblox globals,
-- requires nothing; the Balance table comes in as `bal`.
--
--   Wanted.new(bal) -> W
--   Wanted.add(W, heat, minHeat?)   a crime: heat goes up (to at least minHeat),
--                                   capped at POL_MAX; the unseen wait restarts
--   Wanted.tick(W, dt, seen)        unseen for police.coolS (10) s, heat decays
--                                   police.decay (6) a second
--   Wanted.stars(W) -> 0..5         from the POL_H thresholds
--   Wanted.heat(W) -> number
--   Wanted.reset(W)
--   Wanted.force(stars, bal) -> (cars, officersOut)   police sent at that level
--   Wanted.shoots(stars, bal), Wanted.dmg(stars, bal), Wanted.acc(stars, bal)
--   Wanted.bustStep(t, dt, near, stars, bal) -> (t, busted)

export type W = {
	heat: number,
	unseen: number, -- seconds since a cop last saw a player (or the last crime)
	bal: any,
}

local Wanted = {}

function Wanted.new(bal: any): W
	return { heat = 0, unseen = 0, bal = bal }
end

function Wanted.add(w: W, heat: number, minHeat: number?)
	local h = math.max(w.heat + heat, minHeat or 0)
	w.heat = math.min(w.bal.POL_MAX, h)
	w.unseen = 0
end

function Wanted.tick(w: W, dt: number, seen: boolean)
	if seen then
		w.unseen = 0
		return
	end
	local p = w.bal.police
	local before = w.unseen
	w.unseen = before + dt
	-- only the part of this tick past the wait decays
	local decayS = w.unseen - math.max(before, p.coolS)
	if decayS > 0 and w.heat > 0 then
		w.heat = math.max(0, w.heat - p.decay * decayS)
	end
end

function Wanted.stars(w: W): number
	local s = 0
	for _, h in w.bal.POL_H do
		if w.heat >= h then
			s += 1
		end
	end
	return s
end

function Wanted.heat(w: W): number
	return w.heat
end

function Wanted.reset(w: W)
	w.heat = 0
	w.unseen = 0
end

-- Police sent at `stars`: (cars, officers who get out of each car).
-- 1 to 2 stars: one car; one officer gets out to arrest a player on foot.
-- From footStars: stars - 1 cars of perCar officers, capped by maxCars and footMax.
function Wanted.force(stars: number, bal: any): (number, number)
	local c = bal.crime
	if stars <= 0 then
		return 0, 0
	end
	if stars < c.footStars then
		return 1, 1
	end
	local cars = math.min(stars - 1, bal.police.maxCars)
	local out = math.min(c.perCar, math.floor(c.footMax / math.max(1, cars)))
	return cars, out
end

-- Whether one more police car may come: fewer active cars than `want`, fewer than
-- police.maxCars manned cars (crewless wrecks don't hold back reinforcements), and
-- fewer than police.hardCars cars in all (wrecks included, so they can't pile up).
function Wanted.canSpawnCar(active: number, want: number, manned: number, total: number, bal: any): boolean
	return active < want and manned < bal.police.maxCars and total < bal.police.hardCars
end

function Wanted.shoots(stars: number, bal: any): boolean
	return stars >= bal.crime.footStars
end

-- dmg and acc are indexed by stars (index 1 = 0 stars)
function Wanted.dmg(stars: number, bal: any): number
	local d = bal.crime.dmg
	return d[math.clamp(stars, 0, #d - 1) + 1]
end

function Wanted.acc(stars: number, bal: any): number
	local a = bal.crime.acc
	return a[math.clamp(stars, 0, #a - 1) + 1]
end

-- Busted timer for one player: grows while a cop is near (and the level is 1 to 2
-- stars below footStars), restarts otherwise. Busted once it reaches bustS.
function Wanted.bustStep(t: number, dt: number, near: boolean, stars: number, bal: any): (number, boolean)
	if not near or stars <= 0 or stars >= bal.crime.footStars then
		return 0, false
	end
	local nt = t + dt
	return nt, nt >= bal.police.bustS
end

return Wanted
