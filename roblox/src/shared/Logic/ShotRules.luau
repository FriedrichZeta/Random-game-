-- Pure shot validation numbers (no Roblox APIs; tested with Lune in tests/ShotRules.spec.luau).
-- Used by src/server/GunService.server.luau. Notes: section 2.1.

local ShotRules = {}

ShotRules.ORIGIN_BASE = 6 -- studs from the server's view of the head
ShotRules.ORIGIN_MOVE_TIME = 0.3 -- the head view lags: allow speed x 0.3 s ...
ShotRules.ORIGIN_MOVE_MAX = 8 -- ... but at most this much more
ShotRules.WALL_BACKOFF = 0.05 -- the shot starts this far back from a wall hit
ShotRules.UNIT_TOLERANCE = 0.02

function ShotRules.isFiniteNumber(v: any): boolean
	return type(v) == "number" and v == v and v ~= math.huge and v ~= -math.huge
end

-- Is (x, y, z) a unit vector (within a small tolerance)? Rejects NaN and infinity.
function ShotRules.isUnit(x: any, y: any, z: any): boolean
	if not (ShotRules.isFiniteNumber(x) and ShotRules.isFiniteNumber(y) and ShotRules.isFiniteNumber(z)) then
		return false
	end
	return math.abs(math.sqrt(x * x + y * y + z * z) - 1) <= ShotRules.UNIT_TOLERANCE
end

-- How far from the head the server accepts the claimed shot origin.
function ShotRules.originAllowance(speed: number): number
	return ShotRules.ORIGIN_BASE + math.min(ShotRules.ORIGIN_MOVE_MAX, math.max(0, speed) * ShotRules.ORIGIN_MOVE_TIME)
end

function ShotRules.originOk(distanceFromHead: number, speed: number): boolean
	return ShotRules.isFiniteNumber(distanceFromHead) and distanceFromHead <= ShotRules.originAllowance(speed)
end

-- A claimed seed must be a whole number in a sane range (it only drives the spread).
function ShotRules.seedOk(seed: any): boolean
	return ShotRules.isFiniteNumber(seed) and seed == math.floor(seed) and math.abs(seed) <= 2147483647
end

-- Shot hit kinds sent to the shooter's hit marker. A kill beats a headshot beats a body hit.
ShotRules.RANK = { body = 1, head = 2, kill = 3 }
function ShotRules.betterHit(a: string?, b: string?): string?
	if a == nil then
		return b
	end
	if b == nil then
		return a
	end
	return if ShotRules.RANK[b] > ShotRules.RANK[a] then b else a
end

---------------------------------------------------------------------------- per-player cooldown

ShotRules.EQUIP_DELAY = 0.3 -- no shot this soon after a gun is equipped (the notes give none)
ShotRules.CROSS_GUN_MAX = 0.3 -- after any shot, no other gun fires for min(interval, this) x tolerance
ShotRules.TOLERANCE = 0.85

-- Time before which this player may not fire any gun. It survives swaps, so swapping
-- guns and firing in the same frame cannot add up the guns' rates.
function ShotRules.afterShot(nextAllowed: number, now: number, interval: number): number
	return math.max(nextAllowed, now + math.min(interval, ShotRules.CROSS_GUN_MAX) * ShotRules.TOLERANCE)
end

function ShotRules.afterEquip(nextAllowed: number, now: number): number
	return math.max(nextAllowed, now + ShotRules.EQUIP_DELAY)
end

function ShotRules.shotAllowed(now: number, nextAllowed: number): boolean
	return now >= nextAllowed
end

---------------------------------------------------------------------------- ray skipping

ShotRules.MAX_SKIPS = 30

-- A cast skips parts that cannot stop a shot (not collidable, dead bodies). After
-- MAX_SKIPS the shot counts as BLOCKED, never as a miss: failing open would let a
-- shot, the wall rule or a splash check pass through a wall.
function ShotRules.skipOutcome(skips: number): string
	return if skips >= ShotRules.MAX_SKIPS then "blocked" else "continue"
end

return ShotRules
