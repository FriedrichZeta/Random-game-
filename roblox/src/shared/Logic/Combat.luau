--!strict
-- Pure gun rules. No Roblox globals, requires nothing.
-- Vectors are anything with X, Y, Z numbers: a Vector3 in the game, a plain table in
-- the Lune specs.

export type Vec = { X: number, Y: number, Z: number }

local Combat = {}

-- slack on the fire interval, so a little network jitter never drops a fair shot
local RATE_SLACK = 0.1
-- the shot origin the client sends must be this close to the shooter's head (studs)
local ORIGIN_MAX = 6
-- the server sees a moving shooter's head up to about this late (s), and never
-- allows more than LAG_MAX extra studs for it
local LAG_S = 0.3
local LAG_MAX = 8

local function dist(a: Vec, b: Vec): number
	local dx, dy, dz = a.X - b.X, a.Y - b.Y, a.Z - b.Z
	return math.sqrt(dx * dx + dy * dy + dz * dz)
end

-- Damage of one hit: head hits multiply by crime.hsMul.
function Combat.damage(base: number, isHead: boolean, bal: { crime: { hsMul: number } }): number
	if isHead then
		return base * bal.crime.hsMul
	end
	return base
end

-- True when enough time has passed since lastShot to fire again at `rate` shots per
-- second, with 10% slack for latency.
function Combat.canFire(lastShot: number, now: number, rate: number): boolean
	if rate <= 0 then
		return false
	end
	return now - lastShot >= (1 / rate) * (1 - RATE_SLACK)
end

-- One shot floor across all of a player's guns: after a shot from a gun firing
-- `prev.rate` shots a second, no gun fires again before that gun's own gap (with the
-- same slack). Swapping guns between shots therefore never fires faster, or does
-- more damage per second, than the better gun alone. prev is nil before the first
-- shot.
function Combat.canFireAfter(prev: { at: number, rate: number }?, now: number): boolean
	if prev == nil then
		return true
	end
	return Combat.canFire(prev.at, now, prev.rate)
end

-- How far (studs) the client's muzzle may be from the server's view of the head: 6,
-- plus speed * 0.3 s (at most 8 more) because that view lags behind a running or
-- falling shooter.
function Combat.originAllowance(speed: number): number
	return ORIGIN_MAX + math.min(LAG_MAX, math.max(0, speed) * LAG_S)
end

-- The origin the server uses for a shot's tracer. The client's muzzle is kept within
-- Combat.originAllowance(speed) of the head; beyond that the head is used instead:
-- the shot still counts, only its tracer starts at the head.
-- Returns (origin, replaced, allowance); pass allowance on to validShot.
function Combat.shotOrigin(origin: Vec, headPos: Vec, speed: number): (Vec, boolean, number)
	local allowance = Combat.originAllowance(speed)
	if dist(origin, headPos) <= allowance then
		return origin, false, allowance
	end
	return headPos, true, allowance
end

-- True when the origin is within originMax (default 6) studs of the head and the aim
-- point at most `range` studs from the origin.
function Combat.validShot(origin: Vec, aim: Vec, headPos: Vec, range: number, originMax: number?): boolean
	return dist(origin, headPos) <= (originMax or ORIGIN_MAX) and dist(origin, aim) <= range
end

-- Friendly fire is off: true (skip damage) when both attacker and victim are players.
function Combat.friendly(attackerIsPlayer: boolean, victimIsPlayer: boolean): boolean
	return attackerIsPlayer and victimIsPlayer
end

return Combat
