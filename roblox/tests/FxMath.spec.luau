--!strict
local FxMath = require("../src/shared/Logic/FxMath")

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	describe("FxMath.take (rate cap)", function()
		it("allows max per window, then refuses", function()
			local c = FxMath.newCap(3)
			expect(FxMath.take(c, 0)).toBe(true)
			expect(FxMath.take(c, 0.1)).toBe(true)
			expect(FxMath.take(c, 0.2)).toBe(true)
			expect(FxMath.take(c, 0.3)).toBe(false)
		end)
		it("frees a slot once the oldest is a window old", function()
			local c = FxMath.newCap(2)
			FxMath.take(c, 0)
			FxMath.take(c, 0.5)
			expect(FxMath.take(c, 0.99)).toBe(false)
			expect(FxMath.take(c, 1.0)).toBe(true)
			expect(#c.stamps).toBe(2)
		end)
	end)

	describe("FxMath.streak", function()
		it("shows a full streak on the first frame", function()
			local h, tl, done = FxMath.streak(100, 4, 0, 450)
			expect(h).toBe(4)
			expect(tl).toBe(0)
			expect(done).toBe(false)
		end)
		it("flies at its speed", function()
			local h, tl = FxMath.streak(100, 6, 0.1, 600)
			expect(h).toBe(66)
			expect(tl).toBe(60)
		end)
		it("stops at the hit and ends when the tail gets there", function()
			local h, tl, done = FxMath.streak(50, 4, 0.11, 450)
			expect(h).toBe(50)
			expect(tl).toBeNear(49.5, 1e-9)
			expect(done).toBe(false)
			_, _, done = FxMath.streak(50, 4, 0.2, 450)
			expect(done).toBe(true)
		end)
		it("a ray shorter than the streak ends at once", function()
			local h, tl, done = FxMath.streak(2, 4, 0, 450)
			expect(h).toBe(2)
			expect(tl).toBe(0)
			expect(done).toBe(false)
		end)
	end)

	describe("FxMath recoil", function()
		it("kick is capped", function()
			local r = FxMath.newRecoil()
			for _ = 1, 10 do
				FxMath.kickRecoil(r, 1.6, 3, 0)
			end
			expect(r.targetPitch).toBe(3)
		end)
		it("rises fast and recovers by about 0.3 s (pistol)", function()
			local r = FxMath.newRecoil()
			FxMath.kickRecoil(r, 1.6, 3, 0.2)
			local maxPitch = 0
			for _ = 1, 18 do -- 0.3 s at 60 fps
				FxMath.stepRecoil(r, 1 / 60, 0.035, 0.09)
				maxPitch = math.max(maxPitch, r.pitch)
			end
			expect(maxPitch).toBeBetween(0.7, 1.6)
			expect(r.pitch).toBeBetween(0, 0.1)
		end)
		it("held rifle fire settles near 1.1 degrees, under the cap", function()
			local r = FxMath.newRecoil()
			local t = 0
			local nextShot = 0
			local sum, n = 0, 0
			for i = 1, 240 do
				if t >= nextShot then
					FxMath.kickRecoil(r, 0.75, 3, 0)
					nextShot += 1 / 9
				end
				FxMath.stepRecoil(r, 1 / 60, 0.03, 0.10)
				t += 1 / 60
				if i > 180 then -- the last second
					sum += r.pitch
					n += 1
				end
			end
			expect(sum / n).toBeBetween(0.7, 1.5)
			expect(r.targetPitch <= 3).toBe(true)
		end)
	end)

	describe("FxMath.takeRecoilDelta", function()
		it("per-frame deltas over a kick and its recovery sum back to 0", function()
			local r = FxMath.newRecoil()
			local sumP, sumY, maxP = 0, 0, 0
			for frame = 1, 180 do -- 3 s at 60 fps
				if frame <= 27 and frame % 7 == 1 then -- 4 rifle shots
					FxMath.kickRecoil(r, 0.75, 3, if frame % 2 == 0 then 0.3 else -0.2)
				end
				FxMath.stepRecoil(r, 1 / 60, 0.03, 0.10)
				local dp, dy = FxMath.takeRecoilDelta(r)
				sumP += dp
				sumY += dy
				maxP = math.max(maxP, sumP)
			end
			expect(maxP > 0.5).toBe(true) -- the view did kick up
			expect(sumP).toBeNear(0, 1e-3)
			expect(sumY).toBeNear(0, 1e-3)
		end)
		it("the summed deltas always equal the current offset", function()
			local r = FxMath.newRecoil()
			FxMath.kickRecoil(r, 1.6, 3, 0.4)
			local sum = 0
			for _ = 1, 5 do
				FxMath.stepRecoil(r, 1 / 30, 0.035, 0.09)
				sum += (FxMath.takeRecoilDelta(r))
			end
			expect(sum).toBeNear(r.pitch, 1e-9)
		end)
	end)

	describe("FxMath.stepHand", function()
		it("returns to rest in T seconds with a squared ease", function()
			local k, e = FxMath.stepHand(1, 0.06, 0.12)
			expect(k).toBeNear(0.5, 1e-9)
			expect(e).toBeNear(0.25, 1e-9)
			k, e = FxMath.stepHand(k, 0.1, 0.12)
			expect(k).toBe(0)
			expect(e).toBe(0)
		end)
	end)

	describe("FxMath.impactKind", function()
		it("body hits are a puff whatever the material", function()
			expect(FxMath.impactKind(true, "Metal")).toBe("puff")
		end)
		it("metal, soft and hard surfaces", function()
			expect(FxMath.impactKind(false, "DiamondPlate")).toBe("metal")
			expect(FxMath.impactKind(false, "WoodPlanks")).toBe("soft")
			expect(FxMath.impactKind(false, "Asphalt")).toBe("hard")
			expect(FxMath.impactKind(false, nil)).toBe("hard")
		end)
		it("hard hits emit sparks before dust", function()
			expect(FxMath.IMPACT_EMITS.hard[1][1]).toBe("Sparks")
			expect(FxMath.IMPACT_EMITS.hard[2][1]).toBe("Dust")
		end)
	end)
end
