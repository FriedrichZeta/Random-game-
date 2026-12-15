-- Tests for the pure sprint logic (src/shared/Logic/SprintLogic.luau).

local SprintLogic = require("../src/shared/Logic/SprintLogic")

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	describe("SprintLogic", function()
		it("runs at 1.6 times the base speed", function()
			expect(SprintLogic.speed(true, 16)).toBeNear(25.6, 1e-9)
			expect(SprintLogic.speed(false, 16)).toBe(16)
			expect(SprintLogic.speed(true, 10)).toBeNear(16, 1e-9)
		end)

		it("widens the field of view by 8 while sprinting", function()
			expect(SprintLogic.fov(true, 70)).toBe(78)
			expect(SprintLogic.fov(false, 70)).toBe(70)
		end)

		it("smooths toward the target and converges", function()
			local v = 70
			for _ = 1, 120 do
				v = SprintLogic.approach(v, 78, 1 / 60)
			end
			expect(v).toBeNear(78, 0.01)
			for _ = 1, 120 do
				v = SprintLogic.approach(v, 70, 1 / 60)
			end
			expect(v).toBeNear(70, 0.01)
		end)

		it("never overshoots, whatever the frame time", function()
			for _, dt in { 1 / 240, 1 / 60, 1 / 20, 0.5, 5 } do
				local up, down = 70, 78
				for _ = 1, 50 do
					local u = SprintLogic.approach(up, 78, dt)
					expect(u >= up and u <= 78).toBe(true)
					up = u
					local d = SprintLogic.approach(down, 70, dt)
					expect(d <= down and d >= 70).toBe(true)
					down = d
				end
			end
		end)

		it("eases: a longer frame moves further, but each step is part of the gap", function()
			local a = SprintLogic.approach(70, 78, 1 / 60)
			local b = SprintLogic.approach(70, 78, 1 / 30)
			expect(a > 70 and a < 78).toBe(true)
			expect(b > a and b < 78).toBe(true)
			expect(SprintLogic.approach(70, 78, 0)).toBe(70)
		end)

		it("only sprints while sprint is wanted and the player is moving", function()
			expect(SprintLogic.isSprinting(true, 1)).toBe(true)
			expect(SprintLogic.isSprinting(true, 0)).toBe(false)
			expect(SprintLogic.isSprinting(false, 1)).toBe(false)
		end)

		it("turns the RUN toggle off when a sprinting player stops", function()
			-- armed while standing still: stays on, so the player can tap RUN, then move
			expect(SprintLogic.updateToggle(true, false, false)).toBe(true)
			-- moving: stays on
			expect(SprintLogic.updateToggle(true, true, true)).toBe(true)
			-- was moving, now still: off
			expect(SprintLogic.updateToggle(true, true, false)).toBe(false)
			expect(SprintLogic.updateToggle(false, true, false)).toBe(false)
		end)

		it("places RUN above-left of the jump button without overlapping it", function()
			for _, case in {
				{ jx = 2340 - 170, jy = 1080 - 210, js = 120, sw = 2340, sh = 1080 }, -- big phone
				{ jx = 800 - 95, jy = 400 - 90, js = 70, sw = 800, sh = 400 }, -- small phone
				{ jx = 2340 - 170 - 44, jy = 1080 - 210, js = 120, sw = 2340, sh = 1080 }, -- notch inset
			} do
				local x, y, s = SprintLogic.runButtonRect(case.jx, case.jy, case.js)
				-- no overlap with the jump button's square
				local apart = x + s <= case.jx or case.jx + case.js <= x or y + s <= case.jy or case.jy + case.js <= y
				expect(apart).toBe(true)
				-- above and to the left
				expect(x + s <= case.jx).toBe(true)
				expect(y + s <= case.jy + case.js / 2).toBe(true)
				-- on screen
				expect(x >= 0 and y >= 0 and x + s <= case.sw and y + s <= case.sh).toBe(true)
				-- a thumb-sized target
				expect(s >= 48).toBe(true)
			end
		end)
	end)
end
