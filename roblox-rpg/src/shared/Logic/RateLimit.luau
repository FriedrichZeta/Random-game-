--!strict
-- Per-player remote rate limit (look notes 5.8): at most `rate` calls in any 1 s window.

local RateLimit = {}

export type Limiter = { rate: number, times: { number } }

function RateLimit.new(rate: number): Limiter
	return { rate = rate, times = {} }
end

function RateLimit.allow(l: Limiter, now: number): boolean
	local times = l.times
	while #times > 0 and now - times[1] >= 1 do
		table.remove(times, 1)
	end
	if #times >= l.rate then
		return false
	end
	table.insert(times, now)
	return true
end

return RateLimit
