--!strict
-- Day-night maths (pure). The clock is Lighting.ClockTime in hours (0-24).
-- cfg is Balance.dayNight: the lights-off span (offAt to onAt) lasts dayS seconds and
-- the lights-on span lasts nightS seconds, so the cycle is dayS + nightS long.
-- Weights and keyframes follow the look notes, sections 4.2 and 4.3.

local DayCycle = {}

function DayCycle.isNight(clock: number, cfg): boolean
	return clock >= cfg.onAt or clock < cfg.offAt
end

-- Advances the clock by dt seconds, at the day rate while the lights are off and at the
-- night rate while they are on, crossing boundaries exactly.
function DayCycle.advance(clock: number, dt: number, cfg): number
	local dayHours = cfg.onAt - cfg.offAt
	local nightHours = 24 - dayHours
	local c = clock % 24
	local left = dt
	for _ = 1, 16 do
		if left <= 0 then
			break
		end
		local night = DayCycle.isNight(c, cfg)
		local rate = if night then nightHours / cfg.nightS else dayHours / cfg.dayS
		local boundary = if night then cfg.offAt else cfg.onAt
		local hoursTo = (boundary - c) % 24
		if hoursTo <= 0 then
			hoursTo = 24
		end
		local secsTo = hoursTo / rate
		if left < secsTo then
			c = (c + left * rate) % 24
			left = 0
		else
			c = boundary
			left -= secsTo
		end
	end
	return c
end

local function smooth(a: number): number
	a = math.clamp(a, 0, 1)
	return a * a * (3 - 2 * a)
end

-- Returns the day, dusk and night weights (they sum to 1).
function DayCycle.weights(clock: number): (number, number, number)
	local c = clock % 24
	if c >= 20 or c < 5 then
		return 0, 0, 1
	elseif c < 6.5 then
		local a = smooth((c - 5) / 1.5)
		return 0, a, 1 - a
	elseif c < 8 then
		local a = smooth((c - 6.5) / 1.5)
		return a, 1 - a, 0
	elseif c < 16.5 then
		return 1, 0, 0
	elseif c < 18.2 then
		local a = smooth((c - 16.5) / 1.7)
		return 1 - a, a, 0
	else
		local a = smooth((c - 18.2) / 1.8)
		return 0, 1 - a, a
	end
end

-- Blends keys.day / keys.dusk / keys.night by the weights at `clock`. Numbers are
-- mixed directly; {r, g, b} tables channel by channel.
function DayCycle.blend(keys, clock: number): { [string]: any }
	local wd, wk, wn = DayCycle.weights(clock)
	local out = {}
	for name, dv in keys.day do
		local kv, nv = keys.dusk[name], keys.night[name]
		if type(dv) == "number" then
			out[name] = dv * wd + kv * wk + nv * wn
		else
			out[name] = {
				r = dv.r * wd + kv.r * wk + nv.r * wn,
				g = dv.g * wd + kv.g * wk + nv.g * wn,
				b = dv.b * wd + kv.b * wk + nv.b * wn,
			}
		end
	end
	return out
end

return DayCycle
