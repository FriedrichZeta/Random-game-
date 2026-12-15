-- Pure gun rules (no Roblox APIs; tested with Lune in tests/GunLogic.spec.luau).
-- Every function takes a gun table from src/shared/Guns.luau as an argument, so this
-- module requires nothing. Times are seconds on any monotonic clock (os.clock, time()).
--
-- Ammo state, one per gun a player carries:
--   { mag, reserve, lastShot, reloadEnd }   reloadEnd is nil unless a reload is running
-- All functions return new tables; the caller stores them (or copies them to the
-- Tool attributes Mag / Reserve).

local GunLogic = {}

-- A shot may come this much (15%) earlier than the interval: network jitter.
GunLogic.RATE_TOLERANCE = 0.85
GunLogic.MAX_GUNS = 3

---------------------------------------------------------------------------- fire rate

function GunLogic.canFire(now: number, lastShot: number, interval: number): boolean
	return now - lastShot >= interval * GunLogic.RATE_TOLERANCE
end

---------------------------------------------------------------------------- ammo

local function copy(s)
	return { mag = s.mag, reserve = s.reserve, lastShot = s.lastShot, reloadEnd = s.reloadEnd }
end

-- A new gun: full magazine, full reserve.
function GunLogic.newAmmo(gun)
	return { mag = gun.mag, reserve = gun.reserve, lastShot = -math.huge, reloadEnd = nil }
end

function GunLogic.isReloading(state): boolean
	return state.reloadEnd ~= nil
end

-- Try a shot. Returns the new state and "ok" | "reloading" | "empty" | "rate".
-- Only "ok" changes the state; an empty gun never goes below 0 and a refused shot never
-- moves lastShot (so spamming FIRE cannot push the next legal shot away).
function GunLogic.fire(state, gun, now: number)
	if state.reloadEnd ~= nil then
		return state, "reloading"
	end
	if state.mag <= 0 then
		return state, "empty"
	end
	if not GunLogic.canFire(now, state.lastShot, gun.interval) then
		return state, "rate"
	end
	local s = copy(state)
	s.mag -= 1
	s.lastShot = now
	return s, "ok"
end

-- Seconds a reload takes. The Shotgun loads shell by shell (open, one per missing shell,
-- pump) and is never longer than gun.reload, which is the fill from empty; the others
-- take gun.reload however full they are.
function GunLogic.reloadDuration(gun, mag: number): number
	local sh = gun.reloadShell
	if sh then
		local missing = math.max(0, gun.mag - mag)
		return math.min(gun.reload, sh.open + missing * sh.perShell + sh.pump)
	end
	return gun.reload
end

-- How many shells the player sees loaded `elapsed` seconds into a shotgun reload that
-- started with `mag` shells (display only: the ammo changes at the end of the reload).
function GunLogic.shellsShown(gun, mag: number, elapsed: number): number
	local sh = gun.reloadShell
	if not sh then
		return mag
	end
	local loaded = math.floor(math.max(0, elapsed - sh.open) / sh.perShell)
	return math.min(gun.mag, mag + loaded)
end

-- Begin a reload. Returns the new state and "ok" | "reloading" | "full" | "noReserve".
function GunLogic.startReload(state, gun, now: number)
	if state.reloadEnd ~= nil then
		return state, "reloading"
	end
	if state.mag >= gun.mag then
		return state, "full"
	end
	if state.reserve <= 0 then
		return state, "noReserve"
	end
	local s = copy(state)
	s.reloadEnd = now + GunLogic.reloadDuration(gun, state.mag)
	return s, "ok"
end

-- Finish a running reload once its time is up: the magazine is topped up from the
-- reserve all at once. Before that (or with no reload) the state is returned unchanged.
function GunLogic.updateReload(state, gun, now: number)
	if state.reloadEnd == nil or now < state.reloadEnd then
		return state
	end
	local s = copy(state)
	local take = math.min(gun.mag - s.mag, s.reserve)
	s.mag += take
	s.reserve -= take
	s.reloadEnd = nil
	return s
end

-- Swap away from the gun or die: the reload is dropped and the ammo stays exactly as it
-- was (shells are never partly loaded). Swapping back does not resume it.
function GunLogic.cancelReload(state)
	if state.reloadEnd == nil then
		return state
	end
	local s = copy(state)
	s.reloadEnd = nil
	return s
end

-- Add reserve ammo (the chest gives a gun you already have). Returns the new state.
function GunLogic.refillReserve(state, gun)
	local s = copy(state)
	s.reserve = gun.reserve
	return s
end

---------------------------------------------------------------------------- loadout

-- ammo: { [gunId]: state }. Swapping cancels the reload of the gun being put away and
-- touches nothing else, so every gun keeps its own ammo. Returns a new table.
function GunLogic.swap(ammo, fromId: string?, toId: string)
	local out = table.clone(ammo)
	if fromId and out[fromId] then
		out[fromId] = GunLogic.cancelReload(out[fromId])
	end
	if not out[toId] then
		error("swap to a gun that is not carried: " .. toId)
	end
	return out
end

-- Death clears every gun (the respawn starts again with a Pistol).
function GunLogic.die(_ammo)
	return {}
end

-- What the chest does when it hands `name` to a player. owned is the list of gun names
-- carried (any order), held the name currently in hand (or nil). Returns
--   { kind = "refill" }                       already carried: refill its reserve
--   { kind = "add" }                          room for it
--   { kind = "replace", replaced = name }     3 carried: the held gun goes (the last one
--                                             listed if nothing is held)
function GunLogic.grantPlan(owned: { string }, name: string, held: string?)
	for _, n in owned do
		if n == name then
			return { kind = "refill" }
		end
	end
	if #owned < GunLogic.MAX_GUNS then
		return { kind = "add" }
	end
	local replaced = owned[#owned]
	if held then
		for _, n in owned do
			if n == held then
				replaced = held
			end
		end
	end
	return { kind = "replace", replaced = replaced }
end

---------------------------------------------------------------------------- spread

-- The aim cone half angle (degrees) for the current movement: base plus move bloom
-- scaled by horizontal speed (full at walk speed), plus the bloom again in the air.
function GunLogic.currentSpread(gun, speed: number, airborne: boolean, walkSpeed: number?): number
	local walk = walkSpeed or 16
	local s = gun.spread + gun.moveBloom * math.min(1, math.max(0, speed) / walk)
	if airborne then
		s += gun.moveBloom
	end
	return s
end

-- A random offset inside a cone of half angle `deg`, uniform over the disc.
-- rng() returns [0, 1). Returns the two angles in degrees (right, up).
function GunLogic.spreadSample(rng: () -> number, deg: number): (number, number)
	local r = deg * math.sqrt(rng())
	local a = 2 * math.pi * rng()
	return r * math.cos(a), r * math.sin(a)
end

local function normalize(x: number, y: number, z: number): (number, number, number)
	local m = math.sqrt(x * x + y * y + z * z)
	if m == 0 then
		return 0, 0, -1
	end
	return x / m, y / m, z / m
end

-- Turn the unit aim (dx, dy, dz) by an offset (rightDeg, upDeg) around it.
local function tilt(dx: number, dy: number, dz: number, rightDeg: number, upDeg: number): (number, number, number)
	-- right = dir x worldUp = (-dz, 0, dx); looking straight up or down, use the x axis
	local rx, ry, rz = -dz, 0, dx
	if rx * rx + rz * rz < 1e-8 then
		rx, ry, rz = 1, 0, 0
	end
	rx, ry, rz = normalize(rx, ry, rz)
	-- up = right x dir
	local ux, uy, uz = ry * dz - rz * dy, rz * dx - rx * dz, rx * dy - ry * dx
	local tr, tu = math.tan(math.rad(rightDeg)), math.tan(math.rad(upDeg))
	return normalize(dx + rx * tr + ux * tu, dy + ry * tr + uy * tu, dz + rz * tr + uz * tu)
end

-- A unit direction inside the cone around the unit aim (dx, dy, dz).
function GunLogic.coneDirection(
	dx: number,
	dy: number,
	dz: number,
	rng: () -> number,
	deg: number
): (number, number, number)
	local ox, oy = GunLogic.spreadSample(rng, deg)
	return tilt(dx, dy, dz, ox, oy)
end

-- The shotgun fan: `count` pellet directions inside the cone, one per equal angular
-- sector of it (random inside the sector) so the 8 pellets spread out instead of
-- clumping. Returns { {x, y, z}, ... } unit vectors. count 1 is a plain cone sample.
function GunLogic.pelletFan(
	dx: number,
	dy: number,
	dz: number,
	rng: () -> number,
	deg: number,
	count: number
): { { number } }
	local out = {}
	for i = 1, count do
		local r = deg * math.sqrt(rng())
		local a = 2 * math.pi * ((i - 1) + rng()) / count
		local x, y, z = tilt(dx, dy, dz, r * math.cos(a), r * math.sin(a))
		out[i] = { x, y, z }
	end
	return out
end

---------------------------------------------------------------------------- damage

-- Per-pellet shotgun falloff: full damage to falloff.full, linear to minFraction at
-- falloff.far, nothing past it. Guns without a falloff return the damage unchanged.
function GunLogic.pelletDamage(gun, distance: number): number
	local f = gun.falloff
	if not f then
		return gun.damage
	end
	if distance > f.far then
		return 0
	end
	if distance <= f.full then
		return gun.damage
	end
	local t = (distance - f.full) / (f.far - f.full)
	return gun.damage * (1 - (1 - f.minFraction) * t)
end

-- Damage of one hit: the head multiplier applies when the part hit is the head.
function GunLogic.hitDamage(gun, distance: number, isHead: boolean): number
	local d = GunLogic.pelletDamage(gun, distance)
	if isHead then
		d *= gun.headMult
	end
	return d
end

---------------------------------------------------------------------------- rocket

-- Splash damage at distance d from the blast centre, for a target of role
--   "zombie"  full splash
--   "shooter" 30% of it, capped at 40 (never lethal at full health)
--   "player"  another player: no friendly fire, always 0
-- `scale` multiplies the splash (0.5 for a rocket that blew up before it was armed);
-- an unarmed blast never hurts its shooter (see explosionScale). Beyond the radius: 0.
-- The caller does the wall check (ray from the blast to the target).
function GunLogic.splashDamage(rocket, d: number, role: string, scale: number?): number
	if role == "player" then
		return 0
	end
	if d < 0 or d > rocket.radius then
		return 0
	end
	local base = rocket.splash * (1 - rocket.edgeFalloff * d / rocket.radius) * (scale or 1)
	if role == "shooter" then
		return math.min(rocket.selfCap, base * rocket.selfFraction)
	end
	return base
end

-- The splash scale and whether the shooter can be hurt, from how far the rocket flew:
-- under the arming distance it explodes at half strength and spares the shooter.
function GunLogic.explosionScale(rocket, flown: number): (number, boolean)
	if flown < rocket.armDistance then
		return rocket.nearScale, false
	end
	return 1, true
end

-- At most rocket.maxAlive rockets in the world; refuse before any ammo is used.
function GunLogic.canSpawnRocket(rocket, alive: number): boolean
	return alive < rocket.maxAlive
end

return GunLogic
