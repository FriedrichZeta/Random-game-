--!strict
-- Quests, loot and Thornwood's enemies (docs/superpowers/specs/2026-12-15-rpg-world-and-content.md).
local Quests = require("../src/shared/Logic/Quests")
local Loot = require("../src/shared/Logic/Loot")
local EnemyAi = require("../src/shared/Logic/EnemyAi")
local Progression = require("../src/shared/Logic/Progression")
local TownLayout = require("../src/shared/Logic/TownLayout")
local Weapons = require("../src/shared/Logic/Weapons")
local SaveData = require("../src/shared/Logic/SaveData")
local Shop = require("../src/shared/Logic/Shop")
local Skills = require("../src/shared/Logic/Skills")
local WorldLayout = require("../src/shared/Logic/WorldLayout")
local RigData = require("../src/shared/Logic/RigData")

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	describe("Quests", function()
		it("names real townsfolk, real enemies with rewards, and earlier quests that exist", function()
			local seen = {}
			for _, q in Quests.LIST do
				expect(seen[q.id]).toBe(nil)
				seen[q.id] = true
				expect(TownLayout.npc(q.giver) ~= nil).toBe(true)
				expect(EnemyAi.KINDS[q.kind] ~= nil).toBe(true)
				expect(Progression.reward(q.kind) ~= nil).toBe(true)
				expect(q.goal >= 1).toBe(true)
				expect(q.reward.coins > 0 and q.reward.exp > 0).toBe(true)
				expect(q.id:match("^%w+$") ~= nil).toBe(true)
				if q.after then
					expect(Quests.get(q.after) ~= nil).toBe(true)
				end
			end
		end)

		it("offers, counts kills, and pays out once on hand-in", function()
			local p = Progression.newProfile()
			expect(Quests.marker(p, "Hale")).toBe("!")
			local q, st = Quests.forGiver(p, "Hale")
			expect((q :: any).id).toBe("ClearRoad")
			expect(st).toBe("available")
			expect(Quests.accept(p, "ClearRoad")).toBe(true)
			expect(Quests.marker(p, "Hale")).toBe(nil)
			expect(#Quests.onKill(p, "Grunt")).toBe(0)
			for _ = 1, 8 do
				Quests.onKill(p, "Bandit")
			end
			expect(p.quests.ClearRoad.count).toBe(6)
			expect(Quests.status(p, "ClearRoad")).toBe("ready")
			expect(Quests.marker(p, "Hale")).toBe("?")
			local ok, _, reward = Quests.turnIn(p, "ClearRoad", Shop.MAX_POTIONS)
			expect(ok).toBe(true)
			expect((reward :: any).coins).toBe(70)
			expect(p.coins).toBe(70)
			expect(p.exp).toBe(90)
			local again = Quests.turnIn(p, "ClearRoad", Shop.MAX_POTIONS)
			expect(again).toBe(false)
			expect(p.coins).toBe(70)
		end)

		it("keeps later quests locked until the earlier one is done", function()
			local p = Progression.newProfile()
			expect(Quests.status(p, "Brutes")).toBe("locked")
			local ok, why = Quests.accept(p, "Warden")
			expect(ok).toBe(false)
			expect(why).toBe("locked")
			Quests.accept(p, "ClearRoad")
			for _ = 1, 6 do
				Quests.onKill(p, "Bandit")
			end
			Quests.turnIn(p, "ClearRoad", 5)
			expect(Quests.status(p, "Brutes")).toBe("available")
			expect(Quests.marker(p, "Hale")).toBe("!")
			expect(Quests.status(p, "Warden")).toBe("locked")
		end)

		it("won't hand in an unfinished quest or take one twice", function()
			local p = Progression.newProfile()
			Quests.accept(p, "Hunters")
			local ok, why = Quests.accept(p, "Hunters")
			expect(ok).toBe(false)
			expect(why).toBe("taken")
			local ok2, why2 = Quests.turnIn(p, "Hunters", 5)
			expect(ok2).toBe(false)
			expect(why2).toBe("notReady")
			expect(Quests.accept(p, "Nope")).toBe(false)
		end)

		it("caps reward potions at the carry limit", function()
			local p = Progression.newProfile()
			p.potions = 4
			Quests.accept(p, "Hunters")
			for _ = 1, 4 do
				Quests.onKill(p, "Hunter")
			end
			Quests.turnIn(p, "Hunters", 5)
			expect(p.potions).toBe(5)
		end)

		it("round-trips the log through a string and ignores junk", function()
			local p = Progression.newProfile()
			Quests.accept(p, "YardDrill")
			Quests.onKill(p, "Grunt")
			Quests.onKill(p, "Grunt")
			Quests.accept(p, "ClearRoad")
			local back = Quests.decode(Quests.encode(p))
			expect(back.quests.YardDrill.count).toBe(2)
			expect(back.quests.ClearRoad.state).toBe("active")
			local junk = Quests.decode("Nope:a:3,YardDrill:a:999,,x")
			expect(junk.quests.Nope).toBe(nil)
			expect(junk.quests.YardDrill.count).toBe(5)
			expect(next(Quests.decode(nil).quests)).toBe(nil)
		end)

		it("is saved and loaded with the profile, checked", function()
			local rules = SaveData.rules(Shop, Weapons, Skills, Quests)
			local p = Progression.newProfile()
			Quests.accept(p, "ClearRoad")
			Quests.onKill(p, "Bandit")
			local d = SaveData.fromProfile(p, rules)
			expect(d.quests.ClearRoad.count).toBe(1)
			local fresh = Progression.newProfile()
			SaveData.toProfile(d, fresh)
			expect(fresh.quests.ClearRoad.state).toBe("active")
			local bad = SaveData.sanitize({ quests = { ClearRoad = { state = "done", count = -4 }, Fake = { state = "active", count = 1 }, Hunters = "x" } }, rules)
			expect(bad.quests.ClearRoad.count).toBe(6)
			expect(bad.quests.Fake).toBe(nil)
			expect(bad.quests.Hunters).toBe(nil)
			expect(next(SaveData.load(nil, rules).quests)).toBe(nil)
		end)
	end)

	describe("Loot", function()
		local function seq(vals: { number }): () -> number
			local i = 0
			return function()
				i += 1
				return vals[(i - 1) % #vals + 1]
			end
		end

		it("has a loot table and a reward for every enemy kind", function()
			for kind in EnemyAi.KINDS do
				expect(Loot.TABLE[kind] ~= nil).toBe(true)
				expect(Progression.reward(kind) ~= nil).toBe(true)
			end
		end)

		it("drops nothing on bad rolls and a potion and a pouch on good ones", function()
			expect(#Loot.roll("Bandit", seq({ 0.99 }))).toBe(0)
			local d = Loot.roll("Brute", seq({ 0.0, 0.0, 0.5 }))
			expect(#d).toBe(2)
			expect(d[1].item).toBe("potion")
			expect(d[2].item).toBe("pouch")
			expect(d[2].coins).toBeBetween(12, 26)
			expect(#Loot.roll("Nobody", seq({ 0 }))).toBe(0)
		end)

		it("always gives the boss's potions, pouch and weapon", function()
			local d = Loot.roll("Warden", seq({ 0.99 }))
			local n = { potion = 0, pouch = 0, weapon = 0 }
			for _, x in d do
				n[x.item] += 1
			end
			expect(n.potion).toBe(2)
			expect(n.pouch).toBe(1)
			expect(n.weapon).toBe(1)
		end)

		it("picks the first weapon you don't own, or none", function()
			expect(Loot.weaponFor({ Sword = true }, Weapons.ORDER)).toBe(Weapons.ORDER[2])
			local all = {}
			for _, id in Weapons.ORDER do
				all[id] = true
			end
			expect(Loot.weaponFor(all, Weapons.ORDER)).toBe(nil)
		end)
	end)

	describe("Thornwood enemies", function()
		it("gives every kind a brain, a rig and a name, and stocks every camp with known kinds", function()
			for _, k in EnemyAi.KINDS do
				expect(k.brain == "melee" or k.brain == "ranged").toBe(true)
				expect(k.rig == "Grunt" or k.rig == "Archer").toBe(true)
				expect(type(k.name)).toBe("string")
			end
			local camps = table.clone(WorldLayout.CAMPS)
			table.insert(camps, WorldLayout.FORT)
			for _, c in camps do
				expect(#c.enemies >= 1).toBe(true)
				for _, kind in c.enemies do
					expect(EnemyAi.KINDS[kind] ~= nil).toBe(true)
				end
			end
		end)

		it("builds every enemy's body from its rig, under 40 parts, standing at its hip height", function()
			for kind, k in EnemyAi.KINDS do
				local data = RigData.forKind(kind)
				expect(data.kind).toBe(k.rig)
				expect(#data.parts <= 40).toBe(true)
				expect(data.hipHeight).toBeNear(k.hipHeight, 1e-6)
				local v = RigData.VARIANTS[kind]
				expect(if v then v.scale or 1 else 1).toBe(k.scale or 1)
				local names = {}
				for _, p in data.parts do
					expect(names[p.name]).toBe(nil)
					names[p.name] = true
					if p.weld then
						expect(names[p.weld] ~= nil or p.frame ~= nil).toBe(true)
					end
				end
				-- what the animator and the effects look for is still there
				expect(names.HumanoidRootPart and names.Head and names.Eyes).toBe(true)
			end
		end)

		local function chaseTo(s, now: number, d: number)
			return EnemyAi.step(s, now, {
				x = 0, z = 0, px = 0, pz = 0, health = 1,
				targets = { { id = "p", x = d, z = 0, alive = true } },
			})
		end

		it("makes the Warden slam every third attack and never stagger", function()
			local s = EnemyAi.new("Warden")
			local k = EnemyAi.KINDS.Warden
			local starts = {}
			local now = 0
			for _ = 1, 3 do
				local cmd = chaseTo(s, now, 4) -- each call is after the last attack and its cooldown
				table.insert(starts, cmd.start)
				now += 10
			end
			expect(starts[1]).toBe("Windup")
			expect(starts[2]).toBe("Windup")
			expect(starts[3]).toBe("Slam")
			-- the slam lands later than a swing
			local s2 = EnemyAi.new("Warden")
			s2.swings = 2
			chaseTo(s2, 100, 4)
			expect(s2.special).toBe("slam")
			expect(EnemyAi.resolves(s2, 100 + k.resolve)).toBe(false)
			expect(EnemyAi.resolves(s2, 100 + k.slamResolve)).toBe(true)
			local r = EnemyAi.onHit(s2, 101, true)
			expect(r).toBe("Hit")
			expect(s2.mode).toBe("attack")
		end)

		it("enrages the Warden below half health", function()
			local s = EnemyAi.new("Warden")
			local k = EnemyAi.KINDS.Warden
			local cmd = EnemyAi.step(s, 0, { x = 0, z = 0, px = 0, pz = 0, health = 0.4, targets = { { id = "p", x = 30, z = 0, alive = true } } })
			expect(s.enraged).toBe(true)
			expect(cmd.speed).toBeNear(k.speed * k.enrageSpeed, 1e-6)
		end)

		it("lets a finisher stagger a Brute but not a plain hit", function()
			local s = EnemyAi.new("Brute")
			expect(EnemyAi.onHit(s, 0, false)).toBe("Hit")
			expect(EnemyAi.onHit(s, 0, true)).toBe("Stagger")
			local h = EnemyAi.new("Hunter")
			expect(EnemyAi.onHit(h, 0, false)).toBe("Stagger")
		end)

		it("brings the boss back slower than the others", function()
			expect(EnemyAi.respawn("Warden") > EnemyAi.respawn("Bandit")).toBe(true)
			expect(EnemyAi.respawn("Grunt")).toBe(EnemyAi.RESPAWN)
		end)
	end)
end
