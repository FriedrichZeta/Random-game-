--!strict
-- The town shop (town hub note, "Shop").
local Shop = require("../src/shared/Logic/Shop")
local Progression = require("../src/shared/Logic/Progression")

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	local function rich(coins: number)
		local p = Progression.newProfile()
		p.coins = coins
		return p
	end

	describe("Shop", function()
		it("lists three items in order with sell prices at half", function()
			expect(#Shop.ORDER).toBe(3)
			for _, id in Shop.ORDER do
				local item = Shop.ITEMS[id]
				expect(item.sell).toBe(math.floor(item.price / 2))
			end
		end)

		it("buys a potion, takes the coins and stops at five", function()
			local p = rich(200)
			for i = 1, 5 do
				local ok = Shop.buy(p, "Potion")
				expect(ok).toBe(true)
				expect(Shop.count(p, "Potion")).toBe(i)
			end
			expect(p.coins).toBe(200 - 5 * 15)
			local ok, why = Shop.buy(p, "Potion")
			expect(ok).toBe(false)
			expect(why).toBe("full")
			expect(p.coins).toBe(125)
		end)

		it("refuses without enough coins and unknown items", function()
			local p = rich(59)
			local ok, why = Shop.buy(p, "HonedBlade")
			expect(ok).toBe(false)
			expect(why).toBe("coins")
			expect(p.coins).toBe(59)
			ok, why = Shop.buy(p, "Excalibur")
			expect(ok).toBe(false)
			expect(why).toBe("unknown")
			ok, why = Shop.buy(p, 42 :: any)
			expect(ok).toBe(false)
			expect(why).toBe("unknown")
		end)

		it("fills the gear slots once and gives their bonuses", function()
			local p = rich(200)
			expect(Shop.damageBonus(p)).toBe(1)
			expect(Shop.healthBonus(p)).toBe(0)
			expect((Shop.buy(p, "HonedBlade"))).toBe(true)
			expect((Shop.buy(p, "PaddedArmour"))).toBe(true)
			expect(p.gear.weapon).toBe("HonedBlade")
			expect(p.gear.armour).toBe("PaddedArmour")
			expect(Shop.damageBonus(p)).toBeNear(1.15, 1e-9)
			expect(Shop.healthBonus(p)).toBe(25)
			local ok, why = Shop.buy(p, "HonedBlade")
			expect(ok).toBe(false)
			expect(why).toBe("full")
			expect(p.coins).toBe(60)
		end)

		it("sells back for half and refuses what you don't have", function()
			local p = rich(100)
			local ok, why = Shop.sell(p, "Potion")
			expect(ok).toBe(false)
			expect(why).toBe("none")
			Shop.buy(p, "HonedBlade")
			expect((Shop.sell(p, "HonedBlade"))).toBe(true)
			expect(p.gear.weapon).toBe(nil)
			expect(p.coins).toBe(100 - 60 + 30)
			ok, why = Shop.sell(p, "Nope")
			expect(ok).toBe(false)
			expect(why).toBe("unknown")
		end)

		it("drinks a potion with a cooldown, only when hurt and alive", function()
			local p = rich(100)
			local ok, why = Shop.drink(p, 0, 50, 100)
			expect(ok).toBe(false)
			expect(why).toBe("none")
			Shop.buy(p, "Potion")
			Shop.buy(p, "Potion")
			ok, why = Shop.drink(p, 0, 100, 100)
			expect(why).toBe("full")
			ok, why = Shop.drink(p, 0, 0, 100)
			expect(why).toBe("dead")
			local heal
			ok, why, heal = Shop.drink(p, 1, 40, 100)
			expect(ok).toBe(true)
			expect(heal).toBe(50)
			expect(Shop.count(p, "Potion")).toBe(1)
			ok, why = Shop.drink(p, 8.5, 40, 100)
			expect(why).toBe("cooldown")
			ok, why, heal = Shop.drink(p, 9, 70, 100)
			expect(ok).toBe(true)
			expect(heal).toBe(30) -- never past max health
			expect(Shop.count(p, "Potion")).toBe(0)
		end)
	end)
end
