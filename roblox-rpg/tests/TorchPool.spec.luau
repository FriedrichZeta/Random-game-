--!strict
-- The 4-light torch pool and its flicker (low-poly style guide 1.3).
local TorchPool = require("../src/shared/Logic/TorchPool")

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	describe("TorchPool", function()
		local torches = {}
		for i = 0, 9 do
			table.insert(torches, { x = 10 * i, y = 9.8, z = 0 })
		end

		it("picks at most 4 torches, nearest first, within 70 studs", function()
			local pick = TorchPool.pick(torches, 0, 9.8, 0)
			expect(#pick).toBe(4)
			for i = 1, 4 do
				expect(pick[i]).toBe(i)
			end
			local far = TorchPool.pick(torches, 75, 9.8, 0)
			expect(#far).toBe(4)
			expect(far[1]).toBe(8) -- x 70 (index 8) and x 80 (index 9) are both 5 away: the lower index wins
			expect(far[2]).toBe(9)
			local none = TorchPool.pick(torches, 300, 9.8, 0)
			expect(#none).toBe(0)
			local edge = TorchPool.pick(torches, -70, 9.8, 0) -- x 0 is 70 away (in), x 10 is 80 (out)
			expect(#edge).toBe(1)
		end)

		it("gives shadows to none of them", function()
			for rank = 1, 4 do
				expect(TorchPool.hasShadow(rank)).toBe(false)
			end
			expect(TorchPool.MAX_LIGHTS).toBe(4)
		end)

		it("flickers brightness in 1.17..1.83 and range in 17.46..18.54", function()
			local bLo, bHi, rLo, rHi = math.huge, -math.huge, math.huge, -math.huge
			for i = 0, 4000 do
				local b, r = TorchPool.flicker(i / 400, 1.3)
				bLo, bHi = math.min(bLo, b), math.max(bHi, b)
				rLo, rHi = math.min(rLo, r), math.max(rHi, r)
			end
			expect(bLo).toBeBetween(1.16, 1.35)
			expect(bHi).toBeBetween(1.65, 1.84)
			expect(rLo).toBeBetween(17.46, 17.6)
			expect(rHi).toBeBetween(18.4, 18.54)
		end)
	end)
end
