-- Tests for the pure HUD layout (src/shared/Logic/GunHud.luau), built with the real
-- SprintLogic.runButtonRect, against the notes' worked examples (section 6.4).

local GunHud = require("../src/shared/Logic/GunHud")
local SprintLogic = require("../src/shared/Logic/SprintLogic")
local Guns = require("../src/shared/Guns")

local function runRect(J)
	local x, y, s = SprintLogic.runButtonRect(J.x, J.y, J.w)
	return { x = x, y = y, w = s, h = s }
end

local function case(W, H, safe, jw)
	local J
	if jw == 70 then
		J = { x = W - safe.right - 95, y = H - 90, w = 70, h = 70 }
	else
		J = { x = W - safe.right - 170, y = H - 210, w = 120, h = 120 }
	end
	return { W = W, H = H, safe = safe, J = J, RUN = runRect(J) }
end

local NONE = { left = 0, right = 0, top = 0, bottom = 0 }

local CASES = {
	case(800, 360, NONE, 70),
	case(844, 390, { left = 47, right = 47, top = 0, bottom = 21 }, 70),
	case(960, 432, NONE, 70),
	case(1024, 768, NONE, 120),
}
-- the notes use J = (W - 95, ...) for example 2 even with the inset: keep it exact
CASES[2].J = { x = 749, y = 300, w = 70, h = 70 }
CASES[2].RUN = runRect(CASES[2].J)

local function expectRect(expect, r, x, y, w, h)
	expect(r.x).toBe(x)
	expect(r.y).toBe(y)
	expect(r.w).toBe(w)
	expect(r.h).toBe(h)
end

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	describe("GunHud.place worked example 1 (800 x 360)", function()
		local c = CASES[1]
		local p = GunHud.place(c.W, c.H, c.safe, c.J, c.RUN)
		it("builds RUN with the real SprintLogic", function()
			expectRect(expect, c.RUN, 649, 238, 48, 48)
		end)
		it("places FIRE 76 px, 12 left of RUN, bottom 343", function()
			expectRect(expect, p.FIRE, 561, 267, 76, 76)
		end)
		it("places RELOAD 60 px, 12 left of FIRE", function()
			expectRect(expect, p.RELOAD, 489, 283, 60, 60)
		end)
		it("places SWAP 56 px, 12 above RELOAD", function()
			expectRect(expect, p.SWAP, 493, 215, 56, 56)
		end)
		it("places the ammo panel 12 above RUN at the right edge", function()
			expectRect(expect, p.PANEL, 640, 164, 148, 62)
		end)
	end)

	describe("GunHud.place worked example 2 (844 x 390, insets 47 / 47 / 21)", function()
		local c = CASES[2]
		local p = GunHud.place(c.W, c.H, c.safe, c.J, c.RUN)
		it("matches the notes", function()
			expectRect(expect, c.RUN, 693, 268, 48, 48)
			expectRect(expect, p.FIRE, 605, 285, 76, 76)
			expectRect(expect, p.RELOAD, 533, 301, 60, 60)
			expectRect(expect, p.SWAP, 537, 233, 56, 56)
			expectRect(expect, p.PANEL, 637, 194, 148, 62)
		end)
	end)

	describe("GunHud.place for every case", function()
		for i, c in CASES do
			local p = GunHud.place(c.W, c.H, c.safe, c.J, c.RUN)
			local label = string.format("case %d (%d x %d)", i, c.W, c.H)

			it(label .. ": everything is inside the safe area", function()
				for name, r in p do
					expect(r.x >= c.safe.left).toBe(true)
					expect(r.y >= c.safe.top).toBe(true)
					expect(r.x + r.w <= c.W - c.safe.right).toBe(true)
					expect(r.y + r.h <= c.H - c.safe.bottom).toBe(true)
					if name ~= "PANEL" then
						expect(r.w >= 56 and r.h >= 56).toBe(true)
					end
				end
			end)

			it(label .. ": nothing overlaps, jump and RUN included", function()
				local all = { FIRE = p.FIRE, RELOAD = p.RELOAD, SWAP = p.SWAP, PANEL = p.PANEL, J = c.J, RUN = c.RUN }
				local names = { "FIRE", "RELOAD", "SWAP", "PANEL", "J", "RUN" }
				for a = 1, #names do
					for b = a + 1, #names do
						if GunHud.overlaps(all[names[a]], all[names[b]]) then
							error(names[a] .. " overlaps " .. names[b])
						end
					end
				end
			end)

			it(label .. ": FIRE, RELOAD and SWAP stay 12 px from RUN and the jump button", function()
				for _, name in { "FIRE", "RELOAD", "SWAP" } do
					expect(GunHud.separation(p[name], c.RUN) >= 12).toBe(true)
					expect(GunHud.separation(p[name], c.J) >= 12).toBe(true)
				end
				expect(GunHud.separation(p.FIRE, c.RUN)).toBe(12)
				expect(GunHud.separation(p.PANEL, c.RUN) >= 12).toBe(true)
			end)

			it(label .. ": the cluster is right of the thumbstick", function()
				expect(p.RELOAD.x > 0.45 * c.W).toBe(true)
			end)
		end

		it("sizes follow the jump button: 76 / 60 small, 96 / 72 large", function()
			local small = GunHud.place(CASES[1].W, CASES[1].H, CASES[1].safe, CASES[1].J, CASES[1].RUN)
			local big = GunHud.place(CASES[4].W, CASES[4].H, CASES[4].safe, CASES[4].J, CASES[4].RUN)
			expect(small.FIRE.w).toBe(76)
			expect(small.RELOAD.w).toBe(60)
			expect(big.FIRE.w).toBe(96)
			expect(big.RELOAD.w).toBe(72)
		end)

		it("shrinks (never below 56) on a very short screen", function()
			local W, H = 700, 100
			local J = { x = W - 95, y = H - 90, w = 70, h = 70 }
			local RUN = runRect(J)
			local p = GunHud.place(W, H, NONE, J, RUN)
			expect(p.FIRE.w >= 56).toBe(true)
			expect(p.FIRE.w < 76).toBe(true)
			expect(p.RELOAD.w >= 56).toBe(true)
		end)
	end)

	describe("GunHud misc", function()
		it("converts a live rectangle into the HUD's own space", function()
			local live = { x = 693, y = 268, w = 48, h = 48 }
			expectRect(expect, GunHud.toLocal(live, 0, 0), 693, 268, 48, 48)
			-- a gui whose origin is inset (47, 21): the same screen rect lies that much nearer its corner
			expectRect(expect, GunHud.toLocal(live, 47, 21), 646, 247, 48, 48)
			-- the layout function itself is unchanged
			local c = CASES[2]
			local p = GunHud.place(c.W, c.H, c.safe, c.J, GunHud.toLocal(c.RUN, 0, 0))
			expectRect(expect, p.FIRE, 605, 285, 76, 76)
		end)

		it("puts the PC panel 24 px from the corner", function()
			expectRect(expect, GunHud.pcPanel(1920, 1080), 1748, 994, 148, 62)
		end)

		it("sets the crosshair gap from the spread, 5 to 30 px", function()
			expect(GunHud.crosshairGap(0)).toBe(5)
			expect(GunHud.crosshairGap(1)).toBe(9)
			expect(GunHud.crosshairGap(2.5)).toBe(15)
			expect(GunHud.crosshairGap(100)).toBe(30)
		end)

		it("has the notes' low-ammo thresholds", function()
			local want = { pistol = 3, revolver = 2, smg = 8, shotgun = 2, ar = 8, sniper = 2, plasma = 10, rocket = 0 }
			for id, n in want do
				expect(GunHud.lowThreshold(Guns[id])).toBe(n)
			end
		end)

		it("derives the ammo state in the notes' order", function()
			local g = Guns.ar
			expect(GunHud.ammoState(g, 30, 240, false)).toBe("normal")
			expect(GunHud.ammoState(g, 8, 240, false)).toBe("low")
			expect(GunHud.ammoState(g, 9, 240, false)).toBe("normal")
			expect(GunHud.ammoState(g, 0, 240, false)).toBe("empty")
			expect(GunHud.ammoState(g, 0, 0, false)).toBe("noammo")
			expect(GunHud.ammoState(g, 0, 240, true)).toBe("reloading")
			expect(GunHud.ammoState(Guns.rocket, 1, 8, false)).toBe("normal")
			expect(GunHud.ammoState(Guns.rocket, 0, 8, false)).toBe("empty")
			expect(GunHud.magText("empty", 0)).toBe("EMPTY")
			expect(GunHud.magText("noammo", 0)).toBe("NO AMMO")
			expect(GunHud.magText("low", 5)).toBe("5")
		end)
	end)
end
