-- Pure camera recoil and hand kick (no Roblox APIs; tested with Lune in tests/Recoil.spec.luau).
-- Numbers: docs/superpowers/specs/2026-12-15-zombie-ruins-guns-look.md, section 3.
--
-- The camera is only ever moved by per-frame DELTAS (degrees). The state keeps the
-- offset the camera currently has from where the player aimed (pitch, yaw) and the
-- targets those chase. step() returns how much to turn the camera THIS frame; the
-- deltas sum to the offset, and the offset decays to 0, so the aim never drifts.
--
-- Deviation from the notes (a defect fix, listed in the task report): the notes update
--   pitch += (target - pitch) * min(1, dt / rise);  target *= exp(-dt / tau)
-- which depends on the frame rate (a 1/20 s frame snaps to the target while a 1/240 s
-- frame eases in). step() solves the same two equations EXACTLY over dt instead
-- (target decays with tau, pitch chases it with time constant rise), so any frame
-- length gives the same curve and the cap on the target still bounds the pitch.

local Recoil = {}

Recoil.MAX_DT = 0.1 -- a long frame is clamped, never integrated whole

export type State = { targetPitch: number, targetYaw: number, pitch: number, yaw: number }

function Recoil.new(): State
	return { targetPitch = 0, targetYaw = 0, pitch = 0, yaw = 0 }
end

-- One shot (own gun only): the target climbs by `kick` up to the cap and jitters
-- sideways. r is a random number in [0, 1): yaw += U(-yawJ, yawJ).
function Recoil.kick(state: State, recoil, r: number)
	state.targetPitch = math.min(recoil.cap, state.targetPitch + recoil.kick)
	state.targetYaw += (r * 2 - 1) * recoil.yawJ
end

-- Exact solution of  p' = (T - p) / rise,  T' = -T / tau  over dt, from (p0, T0).
-- Returns p(dt), T(dt).
local function advance(p0: number, t0: number, rise: number, tau: number, dt: number): (number, number)
	local a, b = 1 / rise, 1 / tau
	local ea, eb = math.exp(-a * dt), math.exp(-b * dt)
	local p
	if math.abs(a - b) < 1e-9 then
		p = p0 * ea + t0 * a * dt * ea
	else
		p = p0 * ea + t0 * a / (a - b) * (eb - ea)
	end
	return p, t0 * eb
end

-- Advance one frame. Returns (dPitchDeg, dYawDeg): how much to turn the camera now.
function Recoil.step(state: State, recoil, dt: number): (number, number)
	dt = math.clamp(dt, 0, Recoil.MAX_DT)
	if dt == 0 then
		return 0, 0
	end
	local p, tp = advance(state.pitch, state.targetPitch, recoil.rise, recoil.tau, dt)
	local y, ty = advance(state.yaw, state.targetYaw, recoil.rise, recoil.tau, dt)
	local dp, dy = p - state.pitch, y - state.yaw
	state.pitch, state.targetPitch = p, tp
	state.yaw, state.targetYaw = y, ty
	-- fully settled: snap to zero so the loop can go idle (the last delta cancels the rest)
	if math.abs(p) < 1e-4 and math.abs(tp) < 1e-4 and math.abs(y) < 1e-4 and math.abs(ty) < 1e-4 then
		dp, dy = dp - p, dy - y
		state.pitch, state.targetPitch, state.yaw, state.targetYaw = 0, 0, 0, 0
	end
	return dp, dy
end

function Recoil.idle(state: State): boolean
	return state.pitch == 0 and state.yaw == 0 and state.targetPitch == 0 and state.targetYaw == 0
end

---------------------------------------------------------------------------- hand kick

-- k runs from 1 (just fired) down to 0 over T seconds.
function Recoil.handDecay(k: number, dt: number, T: number): number
	return math.max(0, k - dt / T)
end

-- The RightGrip offset for k: studs back toward the shoulder and degrees of muzzle lift,
-- both scaled by k squared (a sharp flick that eases out).
function Recoil.handOffset(k: number, handKick): (number, number)
	local e = k * k
	return handKick.back * e, handKick.up * e
end

---------------------------------------------------------------------------- explosion shake

Recoil.SHAKE_RANGE = 45
Recoil.SHAKE_TIME = 0.5

-- Shake amplitude in degrees at distance d from the blast (0 beyond the range).
function Recoil.shakeAmplitude(d: number): number
	if d >= Recoil.SHAKE_RANGE then
		return 0
	end
	return 1.6 * (1 - math.max(0, d) / Recoil.SHAKE_RANGE)
end

-- Camera offset (pitch, yaw) in degrees t seconds after the blast. The notes' curve is
-- multiplied by a linear window that reaches 0 at SHAKE_TIME, so the shake ends exactly
-- and its per-frame deltas sum to 0 (the raw curve is still 6% of A at 0.5 s).
function Recoil.shakeOffset(t: number, A: number): (number, number)
	if t < 0 or t >= Recoil.SHAKE_TIME or A <= 0 then
		return 0, 0
	end
	local env = A * math.exp(-t / 0.18) * (1 - t / Recoil.SHAKE_TIME)
	local tau = 2 * math.pi
	local pitch = env * (math.sin(tau * 13 * t) * 0.6 + math.sin(tau * 21 * t + 1.3) * 0.4)
	local yaw = env * (math.sin(tau * 13 * t + 2) * 0.6 + math.sin(tau * 21 * t + 3.3) * 0.4)
	return pitch, yaw
end

return Recoil
