--!strict
-- Pure delivery rules (plan Task 6). No Roblox globals, requires nothing.
-- Points are plain { x, y, z } tables in studs; distances are measured on the
-- ground (x and z only). Every function takes the Balance table (`bal`) last.

local Delivery = {}

export type Vec = { x: number, y: number, z: number }

local function flatStuds(a: Vec, b: Vec): number
	local dx, dz = a.x - b.x, a.z - b.z
	return math.sqrt(dx * dx + dz * dz)
end

-- Picks a drop at least bal.job.minM metres from `from`, evenly among those far
-- enough, using one rand() value in [0, 1). With none far enough, the farthest.
-- Returns (index into drops, distance in metres). `drops` must not be empty.
function Delivery.pickDrop(drops: { Vec }, from: Vec, rand: () -> number, bal: any): (number, number)
	assert(#drops > 0, "pickDrop: no drops")
	local far: { number } = {}
	local meters: { number } = {}
	local best, bestM = 1, -1
	for i, d in drops do
		local m = flatStuds(d, from) / bal.STUDS_PER_M
		meters[i] = m
		if m >= bal.job.minM then
			table.insert(far, i)
		end
		if m > bestM then
			best, bestM = i, m
		end
	end
	if #far == 0 then
		return best, bestM
	end
	local k = math.clamp(math.floor(rand() * #far) + 1, 1, #far)
	local idx = far[k]
	return idx, meters[idx]
end

-- True when `pos` is within bal.job.reachStuds of the drop, on the ground.
function Delivery.arrived(pos: Vec, drop: Vec, bal: any): boolean
	return flatStuds(pos, drop) <= bal.job.reachStuds
end

-- True once the job taken at `startedAt` has run out of time at `now` (seconds).
function Delivery.expired(startedAt: number, now: number, bal: any): boolean
	return now - startedAt >= bal.job.limitS
end

-- The co-op bonus for a friend riding as passenger: a share of the pay, on top.
function Delivery.passengerBonus(pay: number, bal: any): number
	return math.floor(pay * bal.job.passengerShare + 0.5)
end

-- The shortest believable trip (seconds) to a drop `meters` away: the straight line
-- at the car's top speed, times job.minTripK. Real roads are longer, so an honest
-- driver never arrives this fast; a teleport does.
function Delivery.minTripS(meters: number, bal: any): number
	return meters * bal.STUDS_PER_M / bal.car.topSpeed * bal.job.minTripK
end

-- True when a job taken at `startedAt` reaches its drop at `now` too soon to be real.
function Delivery.tooQuick(startedAt: number, now: number, meters: number, bal: any): boolean
	return now - startedAt < Delivery.minTripS(meters, bal)
end

-- True when a friend seated `seatedS` seconds of a `tripS`-second trip rode along
-- for most of it (job.rideShare), and so earns the passenger bonus.
function Delivery.rideEarned(seatedS: number, tripS: number, bal: any): boolean
	if tripS <= 0 then
		return false
	end
	return seatedS >= tripS * bal.job.rideShare
end

-- Which car the CAR button seats you in. cands[i] = { d = studs away, own = it is
-- your car, free = it has a free seat }. Your own car wins when it is within `reach`
-- with a free seat; otherwise the nearest car within reach with a free seat. nil
-- when none.
function Delivery.pickCar(cands: { { d: number, own: boolean, free: boolean } }, reach: number): number?
	local best, bestD = nil, math.huge
	local own, ownD = nil, math.huge
	for i, c in cands do
		if c.free and c.d < reach then
			if c.d < bestD then
				best, bestD = i, c.d
			end
			if c.own and c.d < ownD then
				own, ownD = i, c.d
			end
		end
	end
	return own or best
end

-- True when a car moving at `speed` studs/s kills a walker it hits.
function Delivery.carKill(speed: number, bal: any): boolean
	return speed > bal.crime.carKill * bal.STUDS_PER_M
end

return Delivery
