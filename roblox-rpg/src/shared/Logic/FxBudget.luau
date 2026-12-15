--!strict
-- Particle budget (look notes 7): a running count of particles alive. Every Emit(n) adds n until
-- now + its longest lifetime; the 6 torch emitters keep 58 reserved. An Emit that would go above the cap is
-- cut to fit, or skipped if fewer than 2 would remain.

local FxBudget = {}

FxBudget.CAP = 300
FxBudget.TORCH_RESERVE = 58
FxBudget.MIN_BURST = 2

export type Budget = { live: { { n: number, untilT: number } }, alive: number, halve: boolean }

function FxBudget.new(): Budget
	return { live = {}, alive = 0, halve = false }
end

local function expire(b: Budget, now: number)
	local live = b.live
	local i = 1
	while i <= #live do
		if live[i].untilT <= now then
			b.alive -= live[i].n
			live[i] = live[#live]
			live[#live] = nil
		else
			i += 1
		end
	end
end

function FxBudget.alive(b: Budget, now: number): number
	expire(b, now)
	return b.alive + FxBudget.TORCH_RESERVE
end

-- How many of n particles may be emitted now (0 means skip). Records what it allows.
function FxBudget.request(b: Budget, now: number, n: number, lifetime: number): number
	expire(b, now)
	if b.halve then
		n = math.max(1, math.floor(n / 2))
	end
	local room = FxBudget.CAP - FxBudget.TORCH_RESERVE - b.alive
	local allowed = math.min(n, room)
	if allowed < FxBudget.MIN_BURST and allowed < n then
		return 0
	end
	if allowed <= 0 then
		return 0
	end
	b.alive += allowed
	table.insert(b.live, { n = allowed, untilT = now + lifetime })
	return allowed
end

return FxBudget
