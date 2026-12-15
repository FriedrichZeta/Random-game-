-- Pure sprint rules (no Roblox APIs; tested with Lune in tests/SprintLogic.spec.luau).

local SprintLogic = {}

SprintLogic.MULTIPLIER = 1.6 -- 16 -> 25.6
SprintLogic.FOV_BOOST = 8
SprintLogic.EASE_RATE = 10 -- 1/s: about 0.3 s to cover 95% of the gap

function SprintLogic.speed(sprinting: boolean, base: number): number
	return if sprinting then base * SprintLogic.MULTIPLIER else base
end

function SprintLogic.fov(sprinting: boolean, baseFov: number): number
	return if sprinting then baseFov + SprintLogic.FOV_BOOST else baseFov
end

-- Exponential ease from current toward target over one frame of length dt. Each step
-- covers a fraction (0..1) of the remaining gap, so it converges and never overshoots,
-- whatever the frame rate.
function SprintLogic.approach(current: number, target: number, dt: number, rate: number?): number
	local k = 1 - math.exp(-(rate or SprintLogic.EASE_RATE) * math.max(dt, 0))
	local v = current + (target - current) * k
	if math.abs(target - v) < 0.001 then
		return target
	end
	return v
end

function SprintLogic.isSprinting(wanted: boolean, moveMagnitude: number): boolean
	return wanted and moveMagnitude > 0
end

-- The phone RUN toggle: tapping it while standing still arms it; once the player has
-- moved with it on, stopping turns it off.
function SprintLogic.updateToggle(toggled: boolean, wasMoving: boolean, moving: boolean): boolean
	if toggled and wasMoving and not moving then
		return false
	end
	return toggled
end

-- Where the RUN button goes, in absolute screen pixels, from the jump button's absolute
-- top-left (jx, jy) and size js: a square up and to the left of it, a gap away, so the
-- two never overlap. Returns x, y, size.
function SprintLogic.runButtonRect(jx: number, jy: number, js: number): (number, number, number)
	local s = math.max(48, math.floor(js * 0.6 + 0.5))
	local gap = math.max(8, math.floor(js * 0.1 + 0.5))
	local x = jx - gap - s
	local y = jy - gap - s * 0.5
	return math.max(0, x), math.max(0, y), s
end

return SprintLogic
