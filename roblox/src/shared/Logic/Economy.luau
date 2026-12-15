--!strict
-- Pure coin rules: pay, losses and loot. No Roblox globals, requires nothing.
-- Every function takes the Balance table (`bal`) as its last argument.

local Economy = {}

-- Coins paid for a delivery over `meters` metres.
function Economy.deliveryPay(meters: number, bal: any): number
	return math.floor(bal.job.base + bal.job.perM * meters + 0.5)
end

-- Coins lost when the player is wasted: a share of their coins, capped, but at least
-- `min` (or everything, if they have less), and never more than they have.
function Economy.wastedLoss(coins: number, bal: any): number
	local w = bal.crime.wasted
	return math.min(coins, math.max(math.min(coins, w.min), math.min(w.cap, math.floor(coins * w.share))))
end

-- Coins fined when busted at `stars` stars, never more than the player has.
function Economy.bustedFine(coins: number, stars: number, bal: any): number
	return math.min(coins, stars * bal.police.perStar + bal.police.flat)
end

-- Integer in [range[1], range[2]] (inclusive) from one rand() value in [0, 1).
local function pick(rand: () -> number, range: { number }): number
	local lo, hi = range[1], range[2]
	return math.min(hi, lo + math.floor(rand() * (hi - lo + 1)))
end

-- Coins dropped by a downed walker or cop. Returns (amount, rich).
-- A walker is rich when the first rand() is below richP; a cop is never rich.
function Economy.lootRoll(rand: () -> number, kind: string, bal: any): (number, boolean)
	local c = bal.crime
	if kind == "cop" then
		return pick(rand, c.copLoot), false
	end
	if rand() < c.richP then
		return pick(rand, c.rich), true
	end
	return pick(rand, c.loot), false
end

-- True for a coin amount that may be added: a finite number (not NaN or +-inf, which
-- would make the total unsaveable).
function Economy.validAmount(n: any): boolean
	return type(n) == "number" and n == n and n ~= math.huge and n ~= -math.huge
end

return Economy
