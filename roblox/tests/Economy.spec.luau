--!strict
local Balance = require("../src/shared/Balance")
local Economy = require("../src/shared/Logic/Economy")

-- Returns a rand() that yields the given values in order, then repeats the last.
local function sequence(values: { number }): () -> number
	local i = 0
	return function()
		i = math.min(i + 1, #values)
		return values[i]
	end
end

-- Small seeded LCG so the 1,000-roll checks are deterministic.
local function seeded(seed: number): () -> number
	local state = seed
	return function()
		state = (state * 1103515245 + 12345) % 2147483648
		return state / 2147483648
	end
end

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	describe("Economy.wastedLoss", function()
		it("caps the loss at 5000", function()
			expect(Economy.wastedLoss(50000, Balance)).toBe(5000)
		end)
		it("takes a 20% share", function()
			expect(Economy.wastedLoss(10000, Balance)).toBe(2000)
		end)
		it("takes at least 100", function()
			expect(Economy.wastedLoss(300, Balance)).toBe(100)
		end)
		it("never takes more than the player has", function()
			expect(Economy.wastedLoss(60, Balance)).toBe(60)
		end)
		it("takes nothing from 0 coins", function()
			expect(Economy.wastedLoss(0, Balance)).toBe(0)
		end)
	end)

	describe("Economy.bustedFine", function()
		it("charges 60 per star plus 40", function()
			expect(Economy.bustedFine(1000, 3, Balance)).toBe(220)
		end)
		it("never charges more than the player has", function()
			expect(Economy.bustedFine(100, 3, Balance)).toBe(100)
		end)
	end)

	describe("Economy.deliveryPay", function()
		it("pays 25 + 0.5 per metre", function()
			expect(Economy.deliveryPay(400, Balance)).toBe(225)
		end)
	end)

	describe("Economy.lootRoll", function()
		it("a walker is rich when the first value is below 1/6", function()
			local amount, rich = Economy.lootRoll(sequence({ 0.1, 0.5 }), "walker", Balance)
			expect(rich).toBe(true)
			expect(amount).toBeBetween(Balance.crime.rich[1], Balance.crime.rich[2])
		end)
		it("a walker is not rich when the first value is 1/6 or more", function()
			local amount, rich = Economy.lootRoll(sequence({ 1 / 6, 0.5 }), "walker", Balance)
			expect(rich).toBe(false)
			expect(amount).toBeBetween(Balance.crime.loot[1], Balance.crime.loot[2])
			local _, rich2 = Economy.lootRoll(sequence({ 0.9, 0.5 }), "walker", Balance)
			expect(rich2).toBe(false)
		end)
		it("a cop is never rich, even on a low first value", function()
			local amount, rich = Economy.lootRoll(sequence({ 0.01, 0.01 }), "cop", Balance)
			expect(rich).toBe(false)
			expect(amount).toBeBetween(Balance.crime.copLoot[1], Balance.crime.copLoot[2])
		end)
		it("range ends are reachable (inclusive)", function()
			local lo = Economy.lootRoll(sequence({ 0.5, 0 }), "walker", Balance)
			local hi = Economy.lootRoll(sequence({ 0.5, 0.999999 }), "walker", Balance)
			expect(lo).toBe(Balance.crime.loot[1])
			expect(hi).toBe(Balance.crime.loot[2])
		end)
		it("1,000 seeded rolls stay in range and are integers", function()
			local rand = seeded(12345)
			local richCount = 0
			for _ = 1, 1000 do
				local amount, rich = Economy.lootRoll(rand, "walker", Balance)
				local range = if rich then Balance.crime.rich else Balance.crime.loot
				expect(amount).toBeBetween(range[1], range[2])
				expect(amount % 1).toBe(0)
				if rich then
					richCount += 1
				end
				local copAmount, copRich = Economy.lootRoll(rand, "cop", Balance)
				expect(copRich).toBe(false)
				expect(copAmount).toBeBetween(Balance.crime.copLoot[1], Balance.crime.copLoot[2])
				expect(copAmount % 1).toBe(0)
			end
			-- About 1 in 6 walkers are rich; allow a wide margin.
			expect(richCount).toBeBetween(100, 250)
		end)
	end)
	describe("Economy.validAmount", function()
		it("accepts finite numbers only", function()
			expect(Economy.validAmount(145)).toBe(true)
			expect(Economy.validAmount(-1234)).toBe(true)
			expect(Economy.validAmount(0 / 0)).toBe(false)
			expect(Economy.validAmount(math.huge)).toBe(false)
			expect(Economy.validAmount(-math.huge)).toBe(false)
			expect(Economy.validAmount("5" :: any)).toBe(false)
			expect(Economy.validAmount(nil :: any)).toBe(false)
		end)
	end)
end
