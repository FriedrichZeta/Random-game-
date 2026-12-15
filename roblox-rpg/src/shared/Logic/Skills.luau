--!strict
-- Active skills and mana (skills note). Pure: no Roblox APIs. Skills are data, and each class lists its three
-- skills in hotbar order (E, R, F) in LOADOUTS, so a class system can add its own later without touching the rules.

local Skills = {}

local EPS = 1e-9
local NEVER = -math.huge

Skills.MANA = { max = 100, regen = 6 }
Skills.KEYS = { "E", "R", "F" } -- the hotbar keys, in loadout order
Skills.TOLERANCE = 0.15 -- client timestamp tolerance, as for attacks

export type Skill = {
	id: string,
	name: string,
	mana: number,
	cooldown: number,
	duration: number, -- the whole move: attacks and other skills wait for it
	activeStart: number,
	activeEnd: number,
	mult: number, -- times the level's base hit
	shape: string, -- "circle" (around a point) or "arc" (in front)
	range: number,
	halfAngle: number, -- arc only
	ahead: number, -- circle only: its centre is this far in front of the caster
	knockback: number,
	knockTime: number,
	heavy: boolean, -- staggers, and shows as a heavy hit
	dash: { distance: number, duration: number }?,
	clip: string,
	fx: { kind: string, at: number, radius: number, color: { number } },
	text: string,
}

Skills.LIST = {
	Whirlwind = {
		id = "Whirlwind",
		name = "Whirlwind",
		mana = 25,
		cooldown = 6,
		duration = 0.7,
		activeStart = 0.2,
		activeEnd = 0.45,
		mult = 1.3,
		shape = "circle",
		range = 8,
		halfAngle = 180,
		ahead = 0,
		knockback = 3,
		knockTime = 0.2,
		heavy = false,
		dash = nil,
		clip = "Skill_Whirlwind",
		fx = { kind = "ring", at = 0.2, radius = 8, color = { 255, 214, 120 } },
		text = "Spin and hit everything around you.",
	},
	Lunge = {
		id = "Lunge",
		name = "Lunge",
		mana = 20,
		cooldown = 5,
		duration = 0.55,
		activeStart = 0.15,
		activeEnd = 0.35,
		mult = 1.8,
		shape = "arc",
		range = 7,
		halfAngle = 45,
		ahead = 0,
		knockback = 4,
		knockTime = 0.2,
		heavy = true,
		dash = { distance = 10, duration = 0.3 },
		clip = "Skill_Lunge",
		fx = { kind = "streak", at = 0, radius = 10, color = { 140, 200, 255 } },
		text = "Dash forward and stab.",
	},
	Slam = {
		id = "Slam",
		name = "Ground Slam",
		mana = 40,
		cooldown = 12,
		duration = 0.9,
		activeStart = 0.45,
		activeEnd = 0.55,
		mult = 2.6,
		shape = "circle",
		range = 7,
		halfAngle = 180,
		ahead = 4,
		knockback = 6,
		knockTime = 0.3,
		heavy = true,
		dash = nil,
		clip = "Skill_Slam",
		fx = { kind = "ring", at = 0.45, radius = 7, color = { 255, 140, 60 } },
		text = "Leap and smash the ground in front of you.",
	},
} :: { [string]: Skill }

-- Each class's skills in hotbar order (E, R, F). Only the sword fighter exists so far.
Skills.LOADOUTS = {
	Sword = { "Whirlwind", "Lunge", "Slam" },
}
Skills.DEFAULT_CLASS = "Sword"

function Skills.loadout(class: string?): { string }
	return Skills.LOADOUTS[class or Skills.DEFAULT_CLASS] or Skills.LOADOUTS[Skills.DEFAULT_CLASS]
end

function Skills.get(id: any): Skill?
	if type(id) ~= "string" then
		return nil
	end
	return Skills.LIST[id]
end

-- Is skill `id` one of this class's skills?
function Skills.has(class: string?, id: any): boolean
	for _, s in Skills.loadout(class) do
		if s == id then
			return true
		end
	end
	return false
end

---------------------------------------------------------------------------- mana

export type Mana = { value: number, lastSpend: number }

function Skills.newMana(): Mana
	return { value = Skills.MANA.max, lastSpend = NEVER }
end

function Skills.manaAt(m: Mana, now: number): number
	if m.lastSpend == NEVER then
		return math.min(Skills.MANA.max, m.value)
	end
	return math.min(Skills.MANA.max, m.value + math.max(0, now - m.lastSpend) * Skills.MANA.regen)
end

---------------------------------------------------------------------------- casting

export type Caster = {
	mana: Mana,
	ready: { [string]: number }, -- skill id -> time it may be cast again
	cast: { id: string, start: number }?,
}

function Skills.newCaster(): Caster
	return { mana = Skills.newMana(), ready = {}, cast = nil }
end

function Skills.busy(c: Caster, now: number): boolean
	local cast = c.cast
	if not cast then
		return false
	end
	local s = Skills.LIST[cast.id]
	return now + EPS < cast.start + s.duration
end

-- May `id` start now? ok, or false and why: "unknown", "class", "busy", "cooldown" or "mana".
function Skills.check(c: Caster, class: string?, id: any, now: number, slack: number?): (boolean, string?)
	local s = Skills.get(id)
	if not s then
		return false, "unknown"
	end
	if not Skills.has(class, id) then
		return false, "class"
	end
	if Skills.busy(c, now) then
		return false, "busy"
	end
	if now + (slack or 0) + EPS < (c.ready[s.id] or NEVER) then
		return false, "cooldown"
	end
	if Skills.manaAt(c.mana, now) + EPS < s.mana then
		return false, "mana"
	end
	return true, nil
end

-- Checks, then spends the mana and starts the cooldown and the cast. Same answers as check.
function Skills.start(c: Caster, class: string?, id: any, now: number, slack: number?): (boolean, string?)
	local ok, why = Skills.check(c, class, id, now, slack)
	if not ok then
		return false, why
	end
	local s = Skills.LIST[id :: string]
	c.mana.value = math.max(0, Skills.manaAt(c.mana, now) - s.mana)
	c.mana.lastSpend = now
	c.ready[s.id] = now + s.cooldown
	c.cast = { id = s.id, start = now }
	return true, nil
end

-- Seconds left on a cooldown (0 when ready).
function Skills.cooldownLeft(c: Caster, id: string, now: number): number
	return math.max(0, (c.ready[id] or NEVER) - now)
end

function Skills.isActive(s: Skill, elapsed: number): boolean
	return elapsed >= s.activeStart - EPS and elapsed <= s.activeEnd + EPS
end

-- A dodge may cancel a skill once its hits are over.
function Skills.canDodge(c: Caster, now: number): boolean
	local cast = c.cast
	if not cast then
		return true
	end
	local s = Skills.LIST[cast.id]
	return now - cast.start >= s.activeEnd - EPS or now - cast.start >= s.duration
end

---------------------------------------------------------------------------- hits

-- Is a target at (tx, tz) inside the skill's shape, for a caster at (ax, az) looking along (lx, lz)?
function Skills.inShape(s: Skill, ax: number, az: number, lx: number, lz: number, tx: number, tz: number): boolean
	local ll = math.sqrt(lx * lx + lz * lz)
	local ux, uz = 0, 0
	if ll > 1e-6 then
		ux, uz = lx / ll, lz / ll
	end
	if s.shape == "circle" then
		local cx, cz = ax + ux * s.ahead, az + uz * s.ahead
		local dx, dz = tx - cx, tz - cz
		return dx * dx + dz * dz <= s.range * s.range + EPS
	end
	local dx, dz = tx - ax, tz - az
	local dist = math.sqrt(dx * dx + dz * dz)
	if dist > s.range + EPS then
		return false
	end
	if dist < 1e-6 then
		return true
	end
	if ll < 1e-6 then
		return false
	end
	return (dx * ux + dz * uz) / dist >= math.cos(math.rad(s.halfAngle)) - EPS
end

-- Damage from the level's base hit (combo hit 1) and the gear bonus.
function Skills.damage(s: Skill, baseHit: number, gearBonus: number): number
	return math.round(baseHit * s.mult * gearBonus)
end

-- Distance covered `t` seconds into a dash: fast, then slow (like the dodge).
function Skills.dashDistance(s: Skill, t: number): number
	local d = s.dash
	if not d then
		return 0
	end
	local u = math.clamp(t / d.duration, 0, 1)
	return d.distance * (2 * u - u * u)
end

return Skills
