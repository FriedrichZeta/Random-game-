--!strict
local Balance = require("../src/shared/Balance")
local Piles = require("../src/shared/Logic/Piles")

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect
	local pickR = Balance.studs.pickR

	describe("Piles.claim", function()
		it("lets only the first of two claims on one pile through", function()
			local pile = { taken = false }
			expect(Piles.claim(pile, true, true, 0, pickR)).toBe(true)
			expect(Piles.claim(pile, true, true, 0, pickR)).toBe(false)
			expect(pile.taken).toBe(true)
		end)
		it("refuses a dead player", function()
			local pile = { taken = false }
			expect(Piles.claim(pile, false, true, 0, pickR)).toBe(false)
			expect(pile.taken).toBe(false)
		end)
		it("refuses a player in a car", function()
			local pile = { taken = false }
			expect(Piles.claim(pile, true, false, 0, pickR)).toBe(false)
			expect(pile.taken).toBe(false)
		end)
		it("refuses a player just outside pickR (1.3 m against 1.2 m, in studs)", function()
			local pile = { taken = false }
			expect(Piles.claim(pile, true, true, 1.3 * Balance.STUDS_PER_M, pickR)).toBe(false)
			expect(pile.taken).toBe(false)
		end)
		it("accepts a player exactly at pickR", function()
			local pile = { taken = false }
			expect(Piles.claim(pile, true, true, pickR, pickR)).toBe(true)
		end)
	end)

	describe("Piles.expired", function()
		it("is expired at pileT (60 s)", function()
			expect(Piles.expired(100, 160, Balance.crime.pileT)).toBe(true)
		end)
		it("is not expired at 59.9 s", function()
			expect(Piles.expired(100, 159.9, Balance.crime.pileT)).toBe(false)
		end)
	end)

	describe("Balance.studs", function()
		it("derives crime distances from metres", function()
			expect(Balance.studs.pickR).toBeNear(1.2 * 3.5, 1e-9)
			expect(Balance.studs.stopR).toBeNear(25 * 3.5, 1e-9)
			expect(Balance.studs.shootR).toBeNear(18 * 3.5, 1e-9)
			expect(Balance.studs.refillMin).toBeNear(40 * 3.5, 1e-9)
		end)
	end)
end
