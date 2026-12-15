--!strict
-- HUD layout (look notes 6.1 to 6.3).
local HudLayout = require("../src/shared/Logic/HudLayout")

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	local function rect(r, x, y, w, h)
		expect(r.x).toBe(x)
		expect(r.y).toBe(y)
		expect(r.w).toBe(w)
		expect(r.h).toBe(h)
	end

	describe("HudLayout.place", function()
		it("matches the three worked examples", function()
			local a, d = HudLayout.place(844, 390, { left = 47, right = 47, top = 0, bottom = 21 }, { x = 697, y = 266, w = 88, h = 88 })
			rect(a, 580, 256, 101, 101)
			rect(d, 606, 165, 75, 75)
			a, d = HudLayout.place(667, 375, { left = 0, right = 0, top = 0, bottom = 0 }, { x = 565, y = 283, w = 72, h = 72 })
			rect(a, 466, 275, 83, 83)
			rect(d, 485, 195, 64, 64)
			a, d = HudLayout.place(568, 320, { left = 0, right = 0, top = 0, bottom = 0 }, { x = 478, y = 235, w = 64, h = 64 })
			rect(a, 388, 228, 74, 74)
			rect(d, 398, 148, 64, 64)
		end)
		it("never overlaps hit areas, the jump button or the screen edge across a sweep", function()
			local screens = { { 568, 320 }, { 667, 375 }, { 844, 390 }, { 1024, 768 }, { 1920, 1080 }, { 2778, 1284 } }
			local bad = 0
			for _, s in screens do
				local W, H = s[1], s[2]
				for jw = 56, 120, 4 do
					local safe = { left = 0, right = 0, top = 0, bottom = 0 }
					local J = { x = W - jw - 24, y = H - jw - 20, w = jw, h = jw }
					local a, d = HudLayout.place(W, H, safe, J)
					local ga, gd = HudLayout.grow(a, 8), HudLayout.grow(d, 8)
					if HudLayout.overlap(ga, gd) or HudLayout.overlap(a, J) or HudLayout.overlap(d, J) then
						bad += 1
					end
					if a.w < 72 or d.w < 64 or d.y < 0 or a.y + a.h > H then
						bad += 1
					end
				end
			end
			expect(bad).toBe(0)
		end)
	end)

	describe("HudLayout bars and banner", function()
		it("puts the POTION button left of DODGE, clear of the others and the thumbstick side", function()
			local screens = { { 568, 320 }, { 667, 375 }, { 844, 390 }, { 1024, 768 }, { 1920, 1080 }, { 2778, 1284 } }
			for _, s in screens do
				local W, H = s[1], s[2]
				for jw = 56, 120, 4 do
					local J = { x = W - jw - 24, y = H - jw - 20, w = jw, h = jw }
					local a, d = HudLayout.place(W, H, { left = 0, right = 0, top = 0, bottom = 0 }, J)
					local p = HudLayout.potion(a, d)
					expect(p.w >= 64 and p.h >= 64).toBe(true)
					local gp = HudLayout.grow(p, 8)
					expect(HudLayout.overlap(gp, HudLayout.grow(a, 8))).toBe(false)
					expect(HudLayout.overlap(gp, HudLayout.grow(d, 8))).toBe(false)
					expect(HudLayout.overlap(p, J)).toBe(false)
					expect(p.x >= W * 0.4).toBe(true)
					expect(p.y >= 0).toBe(true)
				end
			end
		end)
		it("matches the 844 x 390 example", function()
			local b = HudLayout.bars(844, { left = 47, right = 47, top = 0, bottom = 21 }, 36)
			rect(b.badge, 63, 44, 44, 44)
			rect(b.health, 115, 44, 253, 22)
			rect(b.stamina, 115, 72, 253, 14)
			rect(b.exp, 115, 92, 253, 10)
			expect(b.bottom).toBe(102)
			expect(HudLayout.banner(844, 390, b.bottom).y).toBe(117)
		end)
	end)
end
