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
			rect(b.mana, 115, 90, 253, 10)
			rect(b.exp, 115, 104, 253, 10)
			expect(b.bottom).toBe(114)
			expect(HudLayout.banner(844, 390, b.bottom).y).toBe(126)
		end)
	end)

	describe("HudLayout skills", function()
		it("places three 64 px skill buttons and RUN clear of everything across a sweep", function()
			local screens = { { 568, 320 }, { 667, 375 }, { 844, 390 }, { 1024, 768 }, { 1920, 1080 }, { 2778, 1284 } }
			local bad = 0
			for _, s in screens do
				local W, H = s[1], s[2]
				-- Roblox's jump button is 70 px on small screens and 120 px on the rest
				local small = math.min(W, H) <= 500
				for jw = if small then 56 else 96, if small then 72 else 140, 4 do
					for _, T in { 0, 36, 58 } do
						local safe = { left = 0, right = 0, top = 0, bottom = 0 }
						local J = { x = W - jw - 24, y = H - jw - 20, w = jw, h = jw }
						local a, d = HudLayout.place(W, H, safe, J)
						local p = HudLayout.potion(a, d)
						local bars = HudLayout.bars(W, safe, T)
						local list = HudLayout.skills(W, H, safe, T, J, a, d, p, { x = 0, y = 0, w = bars.health.x + bars.health.w, h = bars.bottom }, 4)
						if #list ~= 4 then -- three skills and RUN
							bad += 1
						end
						local all = { a, d, p }
						for _, r in list do
							if r.w < 64 or r.h < 64 or r.x < math.floor(W * 0.4) or r.y < T + 8 or r.y + r.h > H or r.x + r.w > W then
								bad += 1
							end
							if HudLayout.overlap(r, J) or HudLayout.overlap(r, { x = 0, y = 0, w = bars.health.x + bars.health.w, h = bars.bottom }) then
								bad += 1
							end
							for _, o in all do
								if HudLayout.overlap(HudLayout.grow(r, 8), HudLayout.grow(o, 8)) then
									bad += 1
								end
							end
							table.insert(all, r)
						end
					end
				end
			end
			expect(bad).toBe(0)
		end)

		it("still finds three spots, apart and on screen, with an oversized jump button", function()
			local bad = 0
			for jw = 56, 140, 2 do
				for _, T in { 0, 36, 58 } do
					local safe = { left = 0, right = 0, top = 0, bottom = 0 }
					local J = { x = 568 - jw - 24, y = 320 - jw - 20, w = jw, h = jw }
					local a, d = HudLayout.place(568, 320, safe, J)
					local p = HudLayout.potion(a, d)
					local list = HudLayout.skills(568, 320, safe, T, J, a, d, p)
					if #list ~= 3 then
						bad += 1
					end
					local all = { a, d, p, J }
					for _, r in list do
						for _, o in all do
							if HudLayout.overlap(r, o) then
								bad += 1
							end
						end
						if r.x < 0 or r.y < T or r.x + r.w > 568 or r.y + r.h > 320 then
							bad += 1
						end
						table.insert(all, r)
					end
				end
			end
			expect(bad).toBe(0)
		end)

		it("puts the first skill left of ATTACK on a common phone", function()
			local safe = { left = 47, right = 47, top = 0, bottom = 21 }
			local J = { x = 697, y = 266, w = 88, h = 88 }
			local a, d = HudLayout.place(844, 390, safe, J)
			local list = HudLayout.skills(844, 390, safe, 36, J, a, d, HudLayout.potion(a, d))
			rect(list[1], a.x - 16 - 64, a.y + a.h - 64, 64, 64)
			rect(list[2], d.x, d.y - 16 - 64, 64, 64)
		end)

		it("centres the PC hotbar at the bottom", function()
			local list = HudLayout.hotbar(1920, 1080, { left = 0, right = 0, top = 0, bottom = 0 }, 4)
			expect(#list).toBe(4)
			expect(list[1].x).toBe(1920 / 2 - (4 * 64 + 3 * 10) / 2)
			expect(list[4].x + 64 - (1920 - list[1].x)).toBe(0)
			expect(list[1].y).toBe(1080 - 20 - 64)
		end)

		it("puts the 64 px weapon button under the bars, clear of every other button", function()
			local screens = { { 568, 320 }, { 667, 375 }, { 844, 390 }, { 1024, 768 }, { 1920, 1080 }, { 2778, 1284 } }
			local bad = 0
			for _, s in screens do
				local W, H = s[1], s[2]
				local small = math.min(W, H) <= 500
				local jw = if small then 70 else 120
				for _, T in { 0, 36, 58 } do
					for _, left in { 0, 44 } do
						local safe = { left = left, right = left, top = 0, bottom = 0 }
						local J = { x = W - left - jw - 24, y = H - jw - 20, w = jw, h = jw }
						local a, d = HudLayout.place(W, H, safe, J)
						local p = HudLayout.potion(a, d)
						local bars = HudLayout.bars(W, safe, T)
						local barsRect = { x = 0, y = 0, w = bars.health.x + bars.health.w, h = bars.bottom }
						local w = HudLayout.weapon(bars)
						if w.h < 64 or w.w < 64 or w.x < left or w.y < bars.bottom or w.y + w.h > H then
							bad += 1
						end
						local others = { a, d, p, J, barsRect }
						for _, r in HudLayout.skills(W, H, safe, T, J, a, d, p, barsRect, 4) do
							table.insert(others, r)
						end
						for _, r in HudLayout.hotbar(W, H, safe, 4) do
							table.insert(others, r)
						end
						for _, o in others do
							if HudLayout.overlap(HudLayout.grow(w, 8), o) then
								bad += 1
							end
						end
					end
				end
			end
			expect(bad).toBe(0)
		end)
	end)
end
