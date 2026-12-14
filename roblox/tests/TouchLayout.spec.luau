--!strict
local TouchLayout = require("../src/shared/Logic/TouchLayout")

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	local function box(slot: number, W: number, H: number)
		local cx, cy, s = TouchLayout.slot(slot, W, H)
		return cx - s / 2, cy - s / 2, cx + s / 2, cy + s / 2, s
	end

	describe("TouchLayout on 1600 x 720 (look notes 7.3)", function()
		it("Shoot is 122 px centred at (1298, 562)", function()
			local cx, cy, s = TouchLayout.slot(TouchLayout.SHOOT, 1600, 720)
			expect(s).toBe(122)
			expect(cx).toBeNear(1298, 0.5)
			expect(cy).toBeNear(562, 0.5)
		end)
		it("Reload is 79 px centred at (1298, 382)", function()
			local cx, cy, s = TouchLayout.slot(TouchLayout.RELOAD, 1600, 720)
			expect(s).toBe(79)
			expect(cx).toBeNear(1298, 0.5)
			expect(cy).toBeNear(382, 0.5)
		end)
		it("Shoot stays left of the jump keep-out (x 1384)", function()
			local _, _, x1 = box(TouchLayout.SHOOT, 1600, 720)
			expect(x1 < 1384).toBe(true)
		end)
	end)

	describe("TouchLayout on 800 x 360", function()
		it("buttons are at least 64 px and Shoot/Reload don't overlap", function()
			local _, _, _, sy1, ss = box(TouchLayout.SHOOT, 800, 360)
			local _, _, _, ry1, rs = box(TouchLayout.RELOAD, 800, 360)
			local _, sy0 = box(TouchLayout.SHOOT, 800, 360)
			expect(ss >= 64 and rs >= 64).toBe(true)
			expect(ry1 < sy0).toBe(true)
			expect(sy1 <= 360).toBe(true)
		end)
		it("Shoot stays left of the jump keep-out (x 685)", function()
			local _, _, x1 = box(TouchLayout.SHOOT, 800, 360)
			expect(x1 < 685).toBe(true)
		end)
	end)
end
