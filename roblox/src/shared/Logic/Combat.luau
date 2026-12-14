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

-- True when the origin is within 6 studs of the head and the aim point at most
-- `range` studs from the origin.
function Combat.validShot(origin: Vec, aim: Vec, headPos: Vec, range: number): boolean
	return dist(origin, headPos) <= ORIGIN_MAX and dist(origin, aim) <= range
end

-- Friendly fire is off: true (skip damage) when both attacker and victim are players.
function Combat.friendly(attackerIsPlayer: boolean, victimIsPlayer: boolean): boolean
	return attackerIsPlayer and victimIsPlayer
end

return Combat
