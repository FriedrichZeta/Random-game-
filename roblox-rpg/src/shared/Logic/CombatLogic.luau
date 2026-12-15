--!strict
-- Sword combo, input buffer, stamina, dodge and the arc test (look notes 4.1, 4.2).
-- Pure: no Roblox APIs. The server runs these on its own clock; the client uses the
-- same rules with no slack to predict its animation.

local CombatLogic = {}

export type Hit = {
	mult: number,
	range: number,
	halfAngle: number,
	duration: number,
	activeStart: number,
	activeEnd: number,
	cancel: number?,
	window: number,
	knockback: number,
	knockTime: number,
	reaction: string,
	reactionTime: number,
	hitStop: number,
}

CombatLogic.HITS = {
	{
		mult = 1.0, range = 7.0, halfAngle = 50, duration = 0.40, activeStart = 0.10, activeEnd = 0.20,
		cancel = 0.30, window = 0.30, knockback = 2.0, knockTime = 0.15, reaction = "Flinch",
		reactionTime = 0.18, hitStop = 0.06,
	},
	{
		mult = 1.0, range = 7.0, halfAngle = 50, duration = 0.40, activeStart = 0.10, activeEnd = 0.20,
		cancel = 0.30, window = 0.30, knockback = 2.0, knockTime = 0.15, reaction = "Flinch",
		reactionTime = 0.18, hitStop = 0.06,
	},
	{
		mult = 1.6, range = 8.0, halfAngle = 60, duration = 0.60, activeStart = 0.20, activeEnd = 0.32,
		cancel = nil, window = 0, knockback = 5.0, knockTime = 0.25, reaction = "Stagger",
		reactionTime = 0.50, hitStop = 0.10,
	},
} :: { Hit }

CombatLogic.SLACK = 0.05 -- server tolerance on the cancel point
CombatLogic.BUFFER = 0.25 -- client input buffer
CombatLogic.FINISH_COOLDOWN = 0.50
CombatLogic.TIMESTAMP_TOLERANCE = 0.15
CombatLogic.REACT_ATTACK_LOCK = 0.25
CombatLogic.REACT_DODGE_LOCK = 0.15

CombatLogic.STAMINA_MAX = 100
CombatLogic.DODGE = {
	cost = 30,
	distance = 9,
	duration = 0.45,
	iStart = 0.05,
	iEnd = 0.35,
	cooldown = 0.20,
	regenDelay = 1.0,
	regenRate = 25,
}

-- Sprint (sprint note in the skills note): hold Shift while moving. It drains stamina, which then waits the
-- usual delay before it regenerates.
CombatLogic.SPRINT = {
	walk = 16,
	speed = 24,
	drain = 14, -- per second
	minStart = 10, -- stamina needed to start
}

local EPS = 1e-9
local NEVER = -math.huge

-- `hits` is the equipped weapon's three-hit table (Weapons.luau); the sword's is HITS.
export type Combo = { hit: number, start: number, lockUntil: number, dodgeLockUntil: number, hits: { Hit } }

function CombatLogic.newCombo(hits: { Hit }?): Combo
	return { hit = 0, start = NEVER, lockUntil = NEVER, dodgeLockUntil = NEVER, hits = hits or CombatLogic.HITS }
end

-- Swaps the weapon's hit table and resets the chain (an equip happens only when idle).
function CombatLogic.setHits(s: Combo, hits: { Hit })
	s.hits = hits
	s.hit = 0
	s.start = NEVER
end

-- Earliest time the swing after `s.hit` may start (with `slack` taken off).
local function readyAt(s: Combo, slack: number): number
	if s.hit == 0 then
		return s.lockUntil
	end
	local h = s.hits[s.hit]
	local at = if h.cancel then s.start + h.cancel else s.start + h.duration + CombatLogic.FINISH_COOLDOWN
	return math.max(at - slack, s.lockUntil)
end

-- Which hit may start at `now`: the hit index, or nil and the earliest time.
function CombatLogic.nextSwing(s: Combo, now: number, slack: number?): (number?, number?)
	local at = readyAt(s, slack or CombatLogic.SLACK)
	if now + EPS < at then
		return nil, at
	end
	if s.hit == 0 or s.hit >= 3 then
		return 1, nil
	end
	local h = s.hits[s.hit]
	if now <= s.start + h.duration + h.window + EPS then
		return s.hit + 1, nil
	end
	return 1, nil
end

function CombatLogic.startSwing(s: Combo, hit: number, now: number)
	s.hit = hit
	s.start = now
end

-- Client tap: "fire" now, "queue" for the returned time, or "drop".
function CombatLogic.tap(s: Combo, now: number): (string, number?)
	local hit, at = CombatLogic.nextSwing(s, now, 0)
	if hit then
		return "fire", nil
	end
	if (at :: number) - now <= CombatLogic.BUFFER + EPS then
		return "queue", at
	end
	return "drop", nil
end

function CombatLogic.isActive(hit: number, elapsed: number, hits: { Hit }?): boolean
	local h = (hits or CombatLogic.HITS)[hit]
	return h ~= nil and elapsed >= h.activeStart - EPS and elapsed <= h.activeEnd + EPS
end

-- True when no swing is playing (a weapon can be swapped).
function CombatLogic.idle(s: Combo, now: number): boolean
	if s.hit == 0 then
		return true
	end
	return now - s.start >= s.hits[s.hit].duration - EPS
end

-- Taking a hit resets the combo and locks attack and dodge for a moment.
function CombatLogic.hitReact(s: Combo, now: number)
	s.hit = 0
	s.start = NEVER
	s.lockUntil = now + CombatLogic.REACT_ATTACK_LOCK
	s.dodgeLockUntil = now + CombatLogic.REACT_DODGE_LOCK
end

-- A dodge may cancel a swing once its active window is over.
function CombatLogic.canDodge(s: Combo, now: number): boolean
	if now + EPS < s.dodgeLockUntil then
		return false
	end
	if s.hit == 0 then
		return true
	end
	local h = s.hits[s.hit]
	return now - s.start >= h.activeEnd - EPS or now - s.start >= h.duration
end

---------------------------------------------------------------------------- stamina

-- drainFrom is set while sprinting: from then on stamina falls instead of regenerating.
export type Stamina = { value: number, lastSpend: number, drainFrom: number? }

function CombatLogic.newStamina(): Stamina
	return { value = CombatLogic.STAMINA_MAX, lastSpend = NEVER, drainFrom = nil }
end

function CombatLogic.staminaAt(st: Stamina, now: number): number
	local from = st.drainFrom
	if from then
		return math.max(0, st.value - math.max(0, now - from) * CombatLogic.SPRINT.drain)
	end
	local d = CombatLogic.DODGE
	local regen = math.max(0, now - st.lastSpend - d.regenDelay) * d.regenRate
	return math.min(CombatLogic.STAMINA_MAX, st.value + regen)
end

-- Spends one dodge's stamina if there is enough. Never goes negative.
function CombatLogic.trySpend(st: Stamina, now: number): boolean
	local v = CombatLogic.staminaAt(st, now)
	if v + EPS < CombatLogic.DODGE.cost then
		return false
	end
	st.value = math.max(0, v - CombatLogic.DODGE.cost)
	st.lastSpend = now
	if st.drainFrom then
		st.drainFrom = now
	end
	return true
end

function CombatLogic.refill(st: Stamina)
	st.value = CombatLogic.STAMINA_MAX
	st.lastSpend = NEVER
	st.drainFrom = nil
end

-- Starts draining for a sprint. False (and no change) when there isn't enough stamina to start.
function CombatLogic.startSprint(st: Stamina, now: number): boolean
	if st.drainFrom then
		return true
	end
	local v = CombatLogic.staminaAt(st, now)
	if v + EPS < CombatLogic.SPRINT.minStart then
		return false
	end
	st.value = v
	st.lastSpend = now
	st.drainFrom = now
	return true
end

-- Stops a sprint; the regen delay counts from now.
function CombatLogic.stopSprint(st: Stamina, now: number)
	if not st.drainFrom then
		return
	end
	st.value = CombatLogic.staminaAt(st, now)
	st.lastSpend = now
	st.drainFrom = nil
end

function CombatLogic.sprintSpent(st: Stamina, now: number): boolean
	return st.drainFrom ~= nil and CombatLogic.staminaAt(st, now) <= EPS
end

---------------------------------------------------------------------------- dodge

-- Distance covered `t` seconds into a dodge: speed falls linearly from 40 to 0.
function CombatLogic.dodgeDistance(t: number): number
	local d = CombatLogic.DODGE
	local tt = math.clamp(t, 0, d.duration)
	local v0 = 2 * d.distance / d.duration
	return v0 * tt - v0 * tt * tt / (2 * d.duration)
end

function CombatLogic.isInvulnerable(dodgeStart: number, now: number): boolean
	local e = now - dodgeStart
	return e >= CombatLogic.DODGE.iStart - EPS and e <= CombatLogic.DODGE.iEnd + EPS
end

function CombatLogic.dodgeReady(lastStart: number, now: number, slack: number?): boolean
	local d = CombatLogic.DODGE
	return now - lastStart >= d.duration + d.cooldown - (slack or CombatLogic.SLACK) - EPS
end

---------------------------------------------------------------------------- hits

-- Flat arc test: attacker at (ax, az) looking along (lx, lz).
function CombatLogic.inArc(
	ax: number,
	az: number,
	lx: number,
	lz: number,
	tx: number,
	tz: number,
	range: number,
	halfAngleDeg: number
): boolean
	local dx, dz = tx - ax, tz - az
	local dist = math.sqrt(dx * dx + dz * dz)
	if dist > range + EPS then
		return false
	end
	if dist < 1e-6 then
		return true
	end
	local ll = math.sqrt(lx * lx + lz * lz)
	if ll < 1e-6 then
		return false
	end
	local cosA = (dx * lx + dz * lz) / (dist * ll)
	return cosA >= math.cos(math.rad(halfAngleDeg)) - EPS
end

function CombatLogic.acceptTimestamp(clientT: number, serverT: number): boolean
	if type(clientT) ~= "number" or clientT ~= clientT then
		return false
	end
	return math.abs(clientT - serverT) <= CombatLogic.TIMESTAMP_TOLERANCE + EPS
end

return CombatLogic
