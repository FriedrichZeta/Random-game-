--!strict
-- The 6-light torch pool and its flicker (look notes section 2).
local TorchPool = require("../src/shared/Logic/TorchPool")

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	describe("TorchPool", function()
		local torches = {}
		for i = 0, 9 do
			table.insert(torches, { x = 10 * i, y = 9.8, z = 0 })
		end

		it("picks at most 6 torches, nearest first, within 80 studs", function()
			local pick = TorchPool.pick(torches, 0, 9.8, 0)
			expect(#pick).toBe(6)
			for i = 1, 6 do
				expect(pick[i]).toBe(i)
			end
			local far = TorchPool.pick(torches, 75, 9.8, 0)
			expect(#far).toBe(6)
			expect(far[1]).toBe(8) -- x 70 (index 8) and x 80 (index 9) are both 5 away: the lower index wins
			local none = TorchPool.pick(torches, 300, 9.8, 0)
			expect(#none).toBe(0)
		end)

		it("gives shadows to the two nearest only", function()
			expect(TorchPool.hasShadow(1)).toBe(true)
			expect(TorchPool.hasShadow(2)).toBe(true)
			expect(TorchPool.hasShadow(3)).toBe(false)
			expect(TorchPool.MAX_LIGHTS).toBe(6)
		end)

		it("flickers brightness in 1.48..2.32 and range in 31..33", function()
			local bLo, bHi, rLo, rHi = math.huge, -math.huge, math.huge, -math.huge
			for i = 0, 4000 do
				local b, r = TorchPool.flicker(i / 400, 1.3)
				bLo, bHi = math.min(bLo, b), math.max(bHi, b)
				rLo, rHi = math.min(rLo, r), math.max(rHi, r)
			end
			expect(bLo).toBeBetween(1.47, 1.7)
			expect(bHi).toBeBetween(2.1, 2.33)
			expect(rLo).toBeBetween(31.0, 31.2)
			expect(rHi).toBeBetween(32.8, 33.0)
		end)
	end)
end
