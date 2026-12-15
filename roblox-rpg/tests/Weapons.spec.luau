--!strict
-- Weapons and Garrick's Forge (docs/superpowers/specs/2026-12-15-rpg-weapons.md).
local Weapons = require("../src/shared/Logic/Weapons")
local CombatLogic = require("../src/shared/Logic/CombatLogic")
local Progression = require("../src/shared/Logic/Progression")
local AnimData = require("../src/shared/Logic/AnimData")
local RigData = require("../src/shared/Logic/RigData")

local FIELDS = {
	"mult", "range", "halfAngle", "duration", "activeStart", "activeEnd", "cancel", "window", "knockback",
	"knockTime", "reaction", "reactionTime", "hitStop",
}

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	local function profile(coins: number)
		local p = Progression.newProfile()
		p.coins = coins
		return p
	end

	-- damage per second of a full chain at max speed, from CombatLogic's own rules
	local function chain(hits): (number, number)
		local s = CombatLogic.newCombo(hits)
		local now, dealt = 0, 0
		while true do
			local hit, at = CombatLogic.nextSwing(s, now, 0)
			if hit then
				if hit == 1 and dealt > 0 then
					break
				end
				CombatLogic.startSwing(s, hit, now)
				dealt += hits[hit].mult
			else
				now = at :: number
			end
		end
		return dealt, now
	end

	describe("Weapons config", function()
		it("lists every weapon in ORDER, starting with the sword", function()
			expect(Weapons.ORDER[1]).toBe("Sword")
			expect(Weapons.DEFAULT).toBe("Sword")
			local n = 0
			for id, w in Weapons.LIST do
				n += 1
				expect(w.id).toBe(id)
				expect(table.find(Weapons.ORDER, id) ~= nil).toBe(true)
			end
			expect(n).toBe(#Weapons.ORDER)
			expect(Weapons.get("Dagger") ~= nil and Weapons.get("Axe") ~= nil).toBe(true)
		end)

		it("keeps the sword's hits equal to CombatLogic.HITS", function()
			local hits = Weapons.LIST.Sword.hits
			for i = 1, 3 do
				for _, f in FIELDS do
					expect(hits[i][f]).toBe(CombatLogic.HITS[i][f])
				end
			end
		end)

		it("gives every weapon three well-formed hits, the third heavy", function()
			for _, id in Weapons.ORDER do
				local hits = Weapons.LIST[id].hits
				expect(#hits).toBe(3)
				for i, h in hits do
					expect(h.activeStart > 0 and h.activeStart < h.activeEnd and h.activeEnd < h.duration).toBe(true)
					if i < 3 then
						expect(h.cancel ~= nil and h.cancel > h.activeEnd and h.cancel < h.duration).toBe(true)
						expect(h.window > 0).toBe(true)
						expect(h.reaction).toBe("Flinch")
					else
						expect(h.cancel).toBe(nil)
						expect(h.reaction).toBe("Stagger")
						expect(h.mult > hits[1].mult).toBe(true)
					end
				end
			end
		end)

		it("makes the Dagger fast and short, the Axe slow, wide and heavy", function()
			local S, D, A = Weapons.hits("Sword"), Weapons.hits("Dagger"), Weapons.hits("Axe")
			for i = 1, 3 do
				expect(D[i].duration < S[i].duration and S[i].duration < A[i].duration).toBe(true)
				expect(D[i].mult < S[i].mult and S[i].mult < A[i].mult).toBe(true)
				expect(D[i].range < S[i].range and S[i].range < A[i].range).toBe(true)
				expect(D[i].halfAngle < S[i].halfAngle and S[i].halfAngle < A[i].halfAngle).toBe(true)
				expect(D[i].hitStop < S[i].hitStop and S[i].hitStop < A[i].hitStop).toBe(true)
			end
			-- a full chain: the dagger finishes first, the axe last; damage per second stays within 25% of the sword
			local sd, st = chain(S)
			local dd, dt = chain(D)
			local ad, at = chain(A)
			expect(dt < st and st < at).toBe(true)
			local sw = sd / st
			expect(dd / dt).toBeBetween(sw * 0.75, sw * 1.25)
			expect(ad / at).toBeBetween(sw * 0.75, sw * 1.25)
		end)

		it("prices weapons for the coin economy and sells back at half price", function()
			expect(Weapons.LIST.Sword.price).toBe(0)
			for _, id in Weapons.ORDER do
				local w = Weapons.LIST[id]
				expect(w.sell).toBe(math.floor(w.price / 2))
			end
			-- a grunt pays 3 coins: the dagger is about a dozen kills, the axe about thirty to forty
			expect(Weapons.LIST.Dagger.price / 3).toBeBetween(10, 20)
			expect(Weapons.LIST.Axe.price / 3).toBeBetween(30, 45)
		end)

		it("has a clip of the hit's length for every attack", function()
			for _, id in Weapons.ORDER do
				for i = 1, 3 do
					local name = Weapons.clip(id, i)
					local clip = AnimData.Player.clips[name]
					expect(clip ~= nil).toBe(true)
					expect(clip.length).toBeNear(Weapons.LIST[id].hits[i].duration, 1e-9)
					local keys = clip.keys
					expect(keys[#keys].t).toBeNear(clip.length, 1e-9)
				end
			end
			expect(Weapons.clip("Sword", 2)).toBe("Attack2")
			expect(Weapons.clip("Axe", 3)).toBe("AxeAttack3")
		end)

		it("builds each model from parts within the budget, with a Handle at the origin", function()
			for _, id in Weapons.ORDER do
				local w = Weapons.LIST[id]
				local parts = w.parts or RigData.Kit.sword
				expect(#parts <= Weapons.MAX_PARTS).toBe(true)
				local handle = nil
				for _, p in parts do
					expect(p.shape == "Box" or p.shape == "Cyl" or p.shape == "Ball").toBe(true)
					if p.name == "Handle" then
						handle = p
					end
				end
				expect(handle ~= nil).toBe(true)
				expect(handle.offset[1] == 0 and handle.offset[2] == 0 and handle.offset[3] == 0).toBe(true)
				if w.parts then
					expect(w.grip ~= nil and w.trailBase ~= nil and w.trailTip ~= nil).toBe(true)
				end
			end
		end)

		it("reads weapon and hit back from an action name", function()
			local id, hit = Weapons.fromAction("Attack3")
			expect(id).toBe("Sword")
			expect(hit).toBe(3)
			id, hit = Weapons.fromAction("DaggerAttack1")
			expect(id).toBe("Dagger")
			expect(hit).toBe(1)
			expect((Weapons.fromAction("AxeAttack2"))).toBe("Axe")
			expect((Weapons.fromAction("Skill_Slam"))).toBe(nil)
			expect((Weapons.fromAction("Attack4"))).toBe(nil)
			expect((Weapons.fromAction("Dodge"))).toBe(nil)
			expect((Weapons.fromAction(nil))).toBe(nil)
		end)
	end)

	describe("Weapons rules", function()
		it("starts with only the sword, equipped", function()
			local p = profile(0)
			expect(Weapons.equipped(p)).toBe("Sword")
			expect(Weapons.encode(p)).toBe("Sword")
			expect(Weapons.owns(p, "Dagger")).toBe(false)
		end)

		it("buys a weapon once, for its price", function()
			local p = profile(100)
			expect(Weapons.buy(p, "Dagger")).toBe(true)
			expect(p.coins).toBe(55)
			expect(Weapons.owns(p, "Dagger")).toBe(true)
			expect(Weapons.equipped(p)).toBe("Sword") -- buying doesn't equip
			local ok, why = Weapons.buy(p, "Dagger")
			expect(ok).toBe(false)
			expect(why).toBe("owned")
			ok, why = Weapons.buy(p, "Axe")
			expect(ok).toBe(false)
			expect(why).toBe("coins")
			expect(p.coins).toBe(55)
			ok, why = Weapons.buy(p, "Sword")
			expect(why).toBe("owned")
			ok, why = Weapons.buy(p, "Spoon")
			expect(why).toBe("unknown")
			ok, why = Weapons.buy(p, 5)
			expect(why).toBe("unknown")
		end)

		it("equips only owned weapons", function()
			local p = profile(200)
			local ok, why = Weapons.equip(p, "Axe")
			expect(ok).toBe(false)
			expect(why).toBe("none")
			Weapons.buy(p, "Axe")
			expect(Weapons.equip(p, "Axe")).toBe(true)
			expect(Weapons.equipped(p)).toBe("Axe")
			ok, why = Weapons.equip(p, "Spoon")
			expect(why).toBe("unknown")
			expect(Weapons.equipped(p)).toBe("Axe")
		end)

		it("sells back at half price, never the sword, and unequips what it sells", function()
			local p = profile(200)
			Weapons.buy(p, "Axe")
			Weapons.equip(p, "Axe")
			local before = p.coins
			expect(Weapons.sell(p, "Axe")).toBe(true)
			expect(p.coins).toBe(before + 55)
			expect(Weapons.equipped(p)).toBe("Sword")
			expect(Weapons.owns(p, "Axe")).toBe(false)
			local ok, why = Weapons.sell(p, "Axe")
			expect(ok).toBe(false)
			expect(why).toBe("none")
			ok, why = Weapons.sell(p, "Sword")
			expect(why).toBe("starter")
			ok, why = Weapons.sell(p, "Spoon")
			expect(why).toBe("unknown")
		end)

		it("cycles through owned weapons in shop order", function()
			local p = profile(500)
			expect(Weapons.nextOwned(p)).toBe("Sword")
			Weapons.buy(p, "Axe")
			Weapons.buy(p, "Dagger")
			expect(Weapons.nextOwned(p)).toBe("Dagger")
			Weapons.equip(p, "Dagger")
			expect(Weapons.nextOwned(p)).toBe("Axe")
			Weapons.equip(p, "Axe")
			expect(Weapons.nextOwned(p)).toBe("Sword")
			expect(Weapons.encode(p)).toBe("Sword,Dagger,Axe")
		end)

		it("decodes the owned list, ignoring junk and always keeping the sword", function()
			local set = Weapons.decode("Dagger,Spoon")
			expect(set.Sword).toBe(true)
			expect(set.Dagger).toBe(true)
			expect(set.Spoon).toBe(nil)
			expect(Weapons.decode(nil).Sword).toBe(true)
		end)

		it("repairs a profile with no weapon fields", function()
			local p: any = { coins = 0 }
			expect(Weapons.equipped(p)).toBe("Sword")
			expect(Weapons.owns(p, "Sword")).toBe(true)
			p.equipped = "Axe" -- not owned
			expect(Weapons.equipped(p)).toBe("Sword")
		end)

		it("works out damage from level, hit and gear", function()
			for level = 1, Progression.MAX_LEVEL do
				for hit = 1, 3 do
					-- the sword matches the old formula
					expect(Weapons.damage("Sword", hit, Progression.damageMultiplier(level))).toBe(Progression.damage(level, hit))
				end
			end
			expect(Weapons.damage("Dagger", 1, 1)).toBe(7) -- 6.5 rounds up
			expect(Weapons.damage("Axe", 3, 1)).toBe(25)
			expect(Weapons.damage("Axe", 1, 1, 1.15)).toBe(17) -- 17.25
			expect(Weapons.damage("Spoon", 1, 1)).toBe(10) -- unknown ids use the sword
		end)
	end)

	describe("CombatLogic with a weapon's hits", function()
		it("chains on the weapon's own cancel points", function()
			local s = CombatLogic.newCombo(Weapons.hits("Dagger"))
			CombatLogic.startSwing(s, 1, 0)
			expect(CombatLogic.nextSwing(s, 0.12)).toBe(nil)
			expect(CombatLogic.nextSwing(s, 0.13)).toBe(2) -- cancel 0.18 minus the 0.05 slack
			s = CombatLogic.newCombo(Weapons.hits("Axe"))
			CombatLogic.startSwing(s, 1, 0)
			expect(CombatLogic.nextSwing(s, 0.40)).toBe(nil)
			expect(CombatLogic.nextSwing(s, 0.43)).toBe(2)
			expect(CombatLogic.isActive(1, 0.3, Weapons.hits("Axe"))).toBe(true)
			expect(CombatLogic.isActive(1, 0.3)).toBe(false) -- the sword's window is over
		end)

		it("swaps hits only between swings", function()
			local s = CombatLogic.newCombo()
			CombatLogic.startSwing(s, 1, 0)
			expect(CombatLogic.idle(s, 0.2)).toBe(false)
			expect(CombatLogic.idle(s, 0.4)).toBe(true)
			CombatLogic.setHits(s, Weapons.hits("Axe"))
			expect(s.hit).toBe(0)
			expect(CombatLogic.nextSwing(s, 0.4)).toBe(1)
			expect(CombatLogic.canDodge(s, 0.4)).toBe(true)
		end)
	end)
end
