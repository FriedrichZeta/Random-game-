--!strict
local Balance = require("../src/shared/Balance")
local Delivery = require("../src/shared/Logic/Delivery")

local S = Balance.STUDS_PER_M

local function v(x: number, z: number)
	return { x = x, y = 0.8, z = z }
end

-- a fixed sequence of rand() values, repeating
local function seq(values: { number }): () -> number
	local i = 0
	return function()
		i = i % #values + 1
		return values[i]
	end
end

-- 12 drops on a ring of radius r metres around the origin
local function ring(r: number)
	local out = {}
	for i = 1, 12 do
		local a = (i - 1) * math.pi * 2 / 12
		table.insert(out, v(math.cos(a) * r * S, math.sin(a) * r * S))
	end
	return out
end

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	describe("Delivery.pickDrop", function()
		it("never returns a drop closer than 120 m", function()
			-- 6 near drops (30 m) and 6 far ones (150 m), from the origin
			local drops = {}
			for i, d in ring(30) do
				if i <= 6 then
					table.insert(drops, d)
				end
			end
			for i, d in ring(150) do
				if i > 6 then
					table.insert(drops, d)
				end
			end
			for k = 0, 99 do
				local idx, meters = Delivery.pickDrop(drops, v(0, 0), seq({ k / 100 }), Balance)
				expect(idx).toBeBetween(7, 12)
				expect(meters >= 120).toBe(true)
				expect(meters).toBeNear(150, 0.01)
			end
		end)

		it("gives a valid index with 12 drops", function()
			local drops = ring(200)
			for _, r in { 0, 0.25, 0.5, 0.75, 0.999999 } do
				local idx, meters = Delivery.pickDrop(drops, v(10, -20), seq({ r }), Balance)
				expect(idx).toBeBetween(1, 12)
				expect(idx % 1).toBe(0)
				expect(meters >= 120).toBe(true)
			end
		end)

		it("measures metres on the ground, ignoring height", function()
			local drops = { { x = 140 * S, y = 50, z = 0 } }
			local idx, meters = Delivery.pickDrop(drops, v(0, 0), seq({ 0.5 }), Balance)
			expect(idx).toBe(1)
			expect(meters).toBeNear(140, 0.001)
		end)

		it("falls back to the farthest drop when none is 120 m away", function()
			local drops = { v(10 * S, 0), v(0, 90 * S), v(-40 * S, 0), v(0, -5 * S) }
			local idx, meters = Delivery.pickDrop(drops, v(0, 0), seq({ 0.3 }), Balance)
			expect(idx).toBe(2)
			expect(meters).toBeNear(90, 0.001)
		end)

		it("spreads its picks over all far drops", function()
			local drops = ring(200)
			local seen = {}
			for k = 0, 11 do
				local idx = Delivery.pickDrop(drops, v(0, 0), seq({ (k + 0.5) / 12 }), Balance)
				seen[idx] = true
			end
			local n = 0
			for _ in seen do
				n += 1
			end
			expect(n).toBe(12)
		end)
	end)

	describe("Delivery.arrived", function()
		it("counts within 15 studs on the ground, not beyond", function()
			local drop = v(100, 100)
			expect(Delivery.arrived({ x = 115, y = 4, z = 100 }, drop, Balance)).toBe(true)
			expect(Delivery.arrived({ x = 110.6, y = 4, z = 110.6 }, drop, Balance)).toBe(true)
			expect(Delivery.arrived({ x = 115.1, y = 0.8, z = 100 }, drop, Balance)).toBe(false)
		end)
	end)

	describe("Delivery.expired", function()
		it("expires at the 4-minute limit", function()
			expect(Delivery.expired(100, 339.9, Balance)).toBe(false)
			expect(Delivery.expired(100, 340, Balance)).toBe(true)
		end)
	end)

	describe("Delivery.passengerBonus", function()
		it("is 50% of the pay, rounded", function()
			expect(Delivery.passengerBonus(100, Balance)).toBe(50)
			expect(Delivery.passengerBonus(101, Balance)).toBe(51)
			expect(Delivery.passengerBonus(0, Balance)).toBe(0)
		end)
	end)

	describe("Delivery.carKill", function()
		it("kills above carKill (9 m/s = 31.5 studs/s) only", function()
			expect(Delivery.carKill(31.5, Balance)).toBe(false)
			expect(Delivery.carKill(31.6, Balance)).toBe(true)
			expect(Delivery.carKill(5, Balance)).toBe(false)
		end)
	end)
	describe("Delivery.tooQuick (anti-teleport)", function()
		it("needs at least minTripK of the straight-line time at top speed", function()
			-- 120 m = 420 studs; at 90 studs/s that is 4.67 s; minTripK 0.6 -> 2.8 s
			expect(Delivery.minTripS(120, Balance)).toBeNear(120 * S / Balance.car.topSpeed * Balance.job.minTripK, 1e-6)
			expect(Delivery.tooQuick(0, 1, 120, Balance)).toBe(true)
			expect(Delivery.tooQuick(0, 2.7, 120, Balance)).toBe(true)
			expect(Delivery.tooQuick(0, 2.9, 120, Balance)).toBe(false)
		end)
		it("grows with distance", function()
			expect(Delivery.minTripS(300, Balance) > Delivery.minTripS(120, Balance)).toBe(true)
		end)
	end)

	describe("Delivery.rideEarned", function()
		it("needs the friend seated for most of the trip", function()
			expect(Delivery.rideEarned(30, 60, Balance)).toBe(false)
			expect(Delivery.rideEarned(36, 60, Balance)).toBe(true)
			expect(Delivery.rideEarned(2, 60, Balance)).toBe(false)
		end)
		it("is false for an empty trip", function()
			expect(Delivery.rideEarned(0, 0, Balance)).toBe(false)
		end)
	end)
	describe("Delivery.pickCar (the CAR / enter action)", function()
		it("prefers your own car in reach over a nearer friend's car", function()
			local cands = {
				{ d = 4, own = false, free = true },
				{ d = 11, own = true, free = true },
			}
			expect(Delivery.pickCar(cands, 14)).toBe(2)
		end)
		it("otherwise the nearest car with a free seat", function()
			local cands = {
				{ d = 9, own = false, free = true },
				{ d = 4, own = false, free = false },
				{ d = 6, own = false, free = true },
			}
			expect(Delivery.pickCar(cands, 14)).toBe(3)
		end)
		it("ignores your own car when it is full or out of reach", function()
			expect(Delivery.pickCar({ { d = 3, own = true, free = false }, { d = 8, own = false, free = true } }, 14)).toBe(2)
			expect(Delivery.pickCar({ { d = 20, own = true, free = true }, { d = 8, own = false, free = true } }, 14)).toBe(2)
			expect(Delivery.pickCar({ { d = 20, own = true, free = true } }, 14)).toBe(nil)
		end)
	end)
end
