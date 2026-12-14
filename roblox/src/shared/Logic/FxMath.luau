--!strict
-- Pure maths for the gun effects (gun polish notes 2 and 4). No Roblox types, so
-- Lune can test it.
--
--   FxMath.newCap(max, window?) -> Cap; FxMath.take(cap, now) -> boolean
--       a "at most `max` per `window` seconds" limit: take() records `now` and
--       returns true, or returns false (skip the effect) when the list is full.
--   FxMath.streak(d, L, t, speed) -> (headDist, tailDist, done)
--       where a flying tracer streak of length L is, t s after the shot, along a
--       ray of length d (notes 2.2).
--   FxMath.newRecoil() / kickRecoil(r, kick, cap, yaw) / stepRecoil(r, dt, rise, tau)
--       / takeRecoilDelta(r) -> (dPitch, dYaw)
--       camera recoil state in degrees (notes 2.6); the camera gets only the delta.
--   FxMath.stepHand(k, dt, T) -> (k, e)  hand kick decay (notes 2.7).
--   FxMath.impactKind(isBody, material?) -> "puff" | "metal" | "soft" | "hard"
--   FxMath.IMPACT_EMITS[kind] -> { {emitter, count} } in priority order (notes 2.3).

local FxMath = {}

export type Cap = { max: number, window: number, stamps: { number } }

function FxMath.newCap(max: number, window: number?): Cap
	return { max = max, window = window or 1, stamps = {} }
end

function FxMath.take(cap: Cap, now: number): boolean
	local s = cap.stamps
	while #s > 0 and now - s[1] >= cap.window do
		table.remove(s, 1)
	end
	if #s >= cap.max then
		return false
	end
	table.insert(s, now)
	return true
end

function FxMath.streak(d: number, L: number, t: number, speed: number): (number, number, boolean)
	-- The tail follows the unclamped head. (The notes' snippet takes it from the
	-- clamped head, which parks the tail at d - L and never ends the streak.)
	local front = L + t * speed
	local headDist = math.min(d, front)
	local tailDist = math.min(d, math.max(0, front - L))
	return headDist, tailDist, tailDist >= d
end

export type Recoil = {
	pitch: number,
	yaw: number,
	targetPitch: number,
	targetYaw: number,
	appliedPitch: number,
	appliedYaw: number,
}

function FxMath.newRecoil(): Recoil
	return { pitch = 0, yaw = 0, targetPitch = 0, targetYaw = 0, appliedPitch = 0, appliedYaw = 0 }
end

-- The change in (pitch, yaw) since the last call, in degrees, and records it as
-- applied. The default camera reads its own CFrame back each frame, so only this
-- change may be added to it; the deltas sum to the current offset, which decays to 0.
function FxMath.takeRecoilDelta(r: Recoil): (number, number)
	local dp = r.pitch - r.appliedPitch
	local dy = r.yaw - r.appliedYaw
	r.appliedPitch = r.pitch
	r.appliedYaw = r.yaw
	return dp, dy
end

-- One shot. `yaw` is the random jitter, already drawn from U(-yawJ, yawJ).
function FxMath.kickRecoil(r: Recoil, kick: number, cap: number, yaw: number)
	r.targetPitch = math.min(cap, r.targetPitch + kick)
	r.targetYaw += yaw
end

function FxMath.stepRecoil(r: Recoil, dt: number, rise: number, tau: number)
	local a = math.min(1, dt / rise)
	r.pitch += (r.targetPitch - r.pitch) * a
	r.yaw += (r.targetYaw - r.yaw) * a
	local decay = math.exp(-dt / tau)
	r.targetPitch *= decay
	r.targetYaw *= decay
end

function FxMath.stepHand(k: number, dt: number, T: number): (number, number)
	k = math.max(0, k - dt / T)
	return k, k * k
end

local METAL = { Metal = true, DiamondPlate = true, CorrodedMetal = true, Foil = true }
local SOFT = { Grass = true, Wood = true, WoodPlanks = true, Fabric = true, Sand = true }

function FxMath.impactKind(isBody: boolean, material: string?): string
	if isBody then
		return "puff"
	elseif material and METAL[material] then
		return "metal"
	elseif material and SOFT[material] then
		return "soft"
	end
	return "hard"
end

-- Most important first: when the emit cap runs out, the later ones (Dust) are skipped.
FxMath.IMPACT_EMITS = {
	puff = { { "Puff", 3 } },
	metal = { { "Sparks", 12 } },
	soft = { { "Dust", 3 } },
	hard = { { "Sparks", 5 }, { "Dust", 2 } },
} :: { [string]: { { any } } }

return FxMath
