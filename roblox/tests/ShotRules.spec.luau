-- Tests for the pure shot validation numbers (src/shared/Logic/ShotRules.luau).

local ShotRules = require("../src/shared/Logic/ShotRules")

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	describe("ShotRules", function()
		it("accepts unit vectors and rejects the rest", function()
			expect(ShotRules.isUnit(0, 0, -1)).toBe(true)
			expect(ShotRules.isUnit(0.6, 0, 0.8)).toBe(true)
			expect(ShotRules.isUnit(1, 1, 1)).toBe(false)
			expect(ShotRules.isUnit(0, 0, 0)).toBe(false)
			expect(ShotRules.isUnit(0, 0, 2)).toBe(false)
			expect(ShotRules.isUnit(0 / 0, 0, 1)).toBe(false)
			expect(ShotRules.isUnit(math.huge, 0, 0)).toBe(false)
			expect(ShotRules.isUnit("1", 0, 0)).toBe(false)
			expect(ShotRules.isUnit(nil, 0, 0)).toBe(false)
		end)

		it("allows 6 studs from the head standing, up to 8 more while running", function()
			expect(ShotRules.originAllowance(0)).toBe(6)
			expect(ShotRules.originAllowance(16)).toBeNear(10.8, 1e-9)
			expect(ShotRules.originAllowance(100)).toBe(14)
			expect(ShotRules.originAllowance(-5)).toBe(6)
			expect(ShotRules.originOk(5.5, 0)).toBe(true)
			expect(ShotRules.originOk(6.5, 0)).toBe(false)
			expect(ShotRules.originOk(6.5, 16)).toBe(true)
			expect(ShotRules.originOk(0 / 0, 16)).toBe(false)
		end)

		it("keeps the client's 5.5 stud muzzle limit inside the server's 6", function()
			expect(5.5 < ShotRules.originAllowance(0)).toBe(true)
		end)

		it("checks seeds", function()
			expect(ShotRules.seedOk(12345)).toBe(true)
			expect(ShotRules.seedOk(1.5)).toBe(false)
			expect(ShotRules.seedOk(nil)).toBe(false)
			expect(ShotRules.seedOk(1e12)).toBe(false)
		end)

		it("ranks hits: kill beats head beats body", function()
			expect(ShotRules.betterHit(nil, "body")).toBe("body")
			expect(ShotRules.betterHit("body", "head")).toBe("head")
			expect(ShotRules.betterHit("kill", "head")).toBe("kill")
			expect(ShotRules.betterHit("head", nil)).toBe("head")
			expect(ShotRules.betterHit(nil, nil)).toBe(nil)
		end)
	end)
end
