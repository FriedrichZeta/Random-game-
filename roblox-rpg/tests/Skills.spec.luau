--!strict
-- Skills and mana (skills note).
local Skills = require("../src/shared/Logic/Skills")
local AnimData = require("../src/shared/Logic/AnimData")

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	describe("Skills data", function()
		it("gives the sword fighter three skills on E, R and F, each defined", function()
			local list = Skills.loadout("Sword")
			expect(#list).toBe(3)
			expect(list[1]).toBe("Whirlwind")
			expect(list[2]).toBe("Lunge")
			expect(list[3]).toBe("Slam")
			expect(table.concat(Skills.KEYS, ",")).toBe("E,R,F")
			for _, id in list do
				local s = Skills.LIST[id]
				expect(s.id).toBe(id)
				expect(s.mana > 0 and s.mana <= Skills.MANA.max).toBe(true)
				expect(s.cooldown >= s.duration).toBe(true)
				expect(s.activeStart < s.activeEnd and s.activeEnd <= s.duration).toBe(true)
				expect((AnimData.Player.clips :: any)[s.clip] ~= nil).toBe(true)
				expect((AnimData.Player.clips :: any)[s.clip].length).toBeNear(s.duration, 1e-9)
				expect(s.shape == "circle" or s.shape == "arc").toBe(true)
			end
		end)

		it("falls back to the sword loadout for an unknown class", function()
			expect(Skills.loadout("Wizard")[1]).toBe("Whirlwind")
			expect(Skills.loadout(nil)[3]).toBe("Slam")
			expect(Skills.has("Sword", "Lunge")).toBe(true)
			expect(Skills.has("Sword", "Fireball")).toBe(false)
		end)
	end)

	describe("Skills mana", function()
		it("starts full and regenerates from the last spend, capped at max", function()
			local c = Skills.newCaster()
			expect(Skills.manaAt(c.mana, 0)).toBe(100)
			expect((Skills.start(c, "Sword", "Slam", 10))).toBe(true)
			expect(Skills.manaAt(c.mana, 10)).toBe(60)
			expect(Skills.manaAt(c.mana, 15)).toBeNear(90, 1e-9)
			expect(Skills.manaAt(c.mana, 100)).toBe(100)
		end)

		it("refuses a skill without enough mana and spends nothing", function()
			local c = Skills.newCaster()
			c.mana.value = 30
			c.mana.lastSpend = 0
			local ok, why = Skills.start(c, "Sword", "Slam", 0)
			expect(ok).toBe(false)
			expect(why).toBe("mana")
			expect(c.mana.value).toBe(30)
			expect(c.cast == nil).toBe(true)
			ok = Skills.start(c, "Sword", "Lunge", 0)
			expect(ok).toBe(true)
			expect(c.mana.value).toBe(10)
		end)
	end)

	describe("Skills casting", function()
		it("starts a cooldown and refuses the same skill until it ends", function()
			local c = Skills.newCaster()
			expect((Skills.start(c, "Sword", "Whirlwind", 0))).toBe(true)
			local ok, why = Skills.check(c, "Sword", "Whirlwind", 3)
			expect(ok).toBe(false)
			expect(why).toBe("cooldown")
			expect(Skills.cooldownLeft(c, "Whirlwind", 4)).toBeNear(2, 1e-9)
			expect((Skills.check(c, "Sword", "Whirlwind", 6))).toBe(true)
			expect(Skills.cooldownLeft(c, "Whirlwind", 7)).toBe(0)
		end)

		it("allows the server's slack on the cooldown only when given", function()
			local c = Skills.newCaster()
			Skills.start(c, "Sword", "Lunge", 0)
			expect((Skills.check(c, "Sword", "Lunge", 4.96))).toBe(false)
			expect((Skills.check(c, "Sword", "Lunge", 4.96, 0.05))).toBe(true)
		end)

		it("blocks a second skill while one runs, then allows it", function()
			local c = Skills.newCaster()
			Skills.start(c, "Sword", "Slam", 0)
			local ok, why = Skills.check(c, "Sword", "Whirlwind", 0.5)
			expect(ok).toBe(false)
			expect(why).toBe("busy")
			expect(Skills.busy(c, 0.9)).toBe(false)
			expect((Skills.check(c, "Sword", "Whirlwind", 0.9))).toBe(true)
		end)

		it("refuses unknown ids, bad types and skills of another class", function()
			local c = Skills.newCaster()
			local ok, why = Skills.check(c, "Sword", "Fireball", 0)
			expect(ok).toBe(false)
			expect(why).toBe("unknown")
			ok, why = Skills.check(c, "Sword", 7 :: any, 0)
			expect(why).toBe("unknown")
			Skills.LOADOUTS.TestClass = { "Lunge" }
			ok, why = Skills.check(c, "TestClass", "Slam", 0)
			expect(ok).toBe(false)
			expect(why).toBe("class")
			Skills.LOADOUTS.TestClass = nil
		end)

		it("lets a dodge cancel a skill only after its hits", function()
			local c = Skills.newCaster()
			expect(Skills.canDodge(c, 0)).toBe(true)
			Skills.start(c, "Sword", "Slam", 0)
			expect(Skills.canDodge(c, 0.3)).toBe(false)
			expect(Skills.canDodge(c, 0.56)).toBe(true)
		end)

		it("opens the hit window only between activeStart and activeEnd", function()
			local s = Skills.LIST.Whirlwind
			expect(Skills.isActive(s, 0.1)).toBe(false)
			expect(Skills.isActive(s, 0.2)).toBe(true)
			expect(Skills.isActive(s, 0.45)).toBe(true)
			expect(Skills.isActive(s, 0.5)).toBe(false)
		end)
	end)

	describe("Skills shapes and damage", function()
		it("hits all around for the Whirlwind", function()
			local s = Skills.LIST.Whirlwind
			expect(Skills.inShape(s, 0, 0, 0, -1, 0, 7.9)).toBe(true) -- behind
			expect(Skills.inShape(s, 0, 0, 0, -1, 5.6, 5.6)).toBe(true)
			expect(Skills.inShape(s, 0, 0, 0, -1, 0, 8.2)).toBe(false)
		end)

		it("hits only in front for the Lunge", function()
			local s = Skills.LIST.Lunge
			expect(Skills.inShape(s, 0, 0, 0, -1, 0, -6.9)).toBe(true)
			expect(Skills.inShape(s, 0, 0, 0, -1, 4, -4)).toBe(true) -- 45 degrees
			expect(Skills.inShape(s, 0, 0, 0, -1, 5, -3)).toBe(false)
			expect(Skills.inShape(s, 0, 0, 0, -1, 0, 3)).toBe(false) -- behind
		end)

		it("centres the Slam 4 studs ahead", function()
			local s = Skills.LIST.Slam
			expect(Skills.inShape(s, 0, 0, 0, -1, 0, -10.9)).toBe(true)
			expect(Skills.inShape(s, 0, 0, 0, -1, 0, 3.5)).toBe(false)
			expect(Skills.inShape(s, 0, 0, 1, 0, 10.5, 0)).toBe(true)
		end)

		it("scales damage from the base hit and the gear bonus", function()
			expect(Skills.damage(Skills.LIST.Slam, 10, 1)).toBe(26)
			expect(Skills.damage(Skills.LIST.Lunge, 10, 1.15)).toBe(21)
			expect(Skills.damage(Skills.LIST.Whirlwind, 17, 1)).toBe(22)
		end)

		it("dashes the Lunge's full distance, fast then slow", function()
			local s = Skills.LIST.Lunge
			expect(Skills.dashDistance(s, 0)).toBe(0)
			expect(Skills.dashDistance(s, 0.15)).toBeNear(7.5, 1e-9)
			expect(Skills.dashDistance(s, 1)).toBeNear(10, 1e-9)
			expect(Skills.dashDistance(Skills.LIST.Slam, 1)).toBe(0)
		end)
	end)
end
