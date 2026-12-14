--!strict
-- Pure coin pile rules. No Roblox globals, requires nothing.

local Piles = {}

-- One player tries to pick up a pile. Succeeds only for an alive player on foot
-- within pickR (same units as dist), and only once per pile: the first success sets
-- pile.taken, every later call returns false. The server runs claims one at a time,
-- so two players reaching a pile in the same frame cannot both get it.
function Piles.claim(pile: { taken: boolean }, playerAlive: boolean, onFoot: boolean, dist: number, pickR: number): boolean
	if pile.taken or not playerAlive or not onFoot or dist > pickR then
		return false
	end
	pile.taken = true
	return true
end

-- A pile born at bornAt is gone at bornAt + pileT seconds.
function Piles.expired(bornAt: number, now: number, pileT: number): boolean
	return now - bornAt >= pileT
end

return Piles
