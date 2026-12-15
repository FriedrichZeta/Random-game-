--!strict
-- The save record (docs/superpowers/specs/2026-12-15-rpg-save-system.md).
local SaveData = require("../src/shared/Logic/SaveData")
local Shop = require("../src/shared/Logic/Shop")
local Weapons = require("../src/shared/Logic/Weapons")
local Skills = require("../src/shared/Logic/Skills")
local Progression = require("../src/shared/Logic/Progression")

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect
	local rules = SaveData.rules(Shop, Weapons, Skills)
	local JOB, OTHER = "server-a", "server-b"

	local function list(l: { string }): string
		return table.concat(l, ",")
	end

	describe("SaveData data", function()
		it("builds its rules from the shop, the weapons and the skills", function()
			expect(rules.maxPotions).toBe(Shop.MAX_POTIONS)
			expect(rules.gear.weapon.HonedBlade).toBe(true)
			expect(rules.gear.armour.PaddedArmour).toBe(true)
			expect(rules.weapons.Axe).toBe(true)
			expect(rules.defaultWeapon).toBe("Sword")
			expect(rules.classes.Sword).toBe(true)
		end)

		it("keys each player's save by user id", function()
			expect(SaveData.key(12345)).toBe("player_12345")
		end)

		it("starts a new player at the defaults", function()
			local d, status = SaveData.load(nil, rules)
			expect(status).toBe("new")
			expect(d.exp + d.coins + d.potions).toBe(0)
			expect(list(d.weapons)).toBe("Sword")
			expect(d.equipped).toBe("Sword")
			expect(d.class).toBe("Sword")
		end)

		it("round-trips a profile through a save", function()
			local p = Progression.newProfile()
			p.exp, p.coins, p.potions = 250, 77, 3
			p.gear.weapon, p.gear.armour = "HonedBlade", "PaddedArmour"
			p.coins += 200
			Weapons.buy(p, "Axe")
			Weapons.buy(p, "Dagger")
			Weapons.equip(p, "Axe")
			local d = SaveData.fromProfile(p, rules)
			local rec = assert(SaveData.commit(nil, JOB, 1000, d, false))
			local back = SaveData.load(rec, rules)
			local q = Progression.newProfile()
			SaveData.toProfile(back, q)
			expect(q.exp).toBe(250)
			expect(q.coins).toBe(p.coins)
			expect(q.potions).toBe(3)
			expect(q.gear.weapon).toBe("HonedBlade")
			expect(q.gear.armour).toBe("PaddedArmour")
			expect(Weapons.encode(q)).toBe("Sword,Dagger,Axe")
			expect(Weapons.equipped(q)).toBe("Axe")
			expect(Progression.levelForExp(q.exp)).toBe(Progression.levelForExp(250))
		end)

		it("clamps numbers and drops junk", function()
			local d = SaveData.sanitize({
				exp = -5,
				coins = 1e12,
				potions = 99,
				gear = { weapon = "Excalibur", armour = 12 },
				weapons = { "Axe", "Spoon", 7, "Axe" },
				equipped = "Spoon",
				class = "Wizard",
			}, rules)
			expect(d.exp).toBe(0)
			expect(d.coins).toBe(SaveData.MAX_COINS)
			expect(d.potions).toBe(Shop.MAX_POTIONS)
			expect(d.gear.weapon).toBe(nil)
			expect(d.gear.armour).toBe(nil)
			expect(list(d.weapons)).toBe("Sword,Axe")
			expect(d.equipped).toBe("Sword")
			expect(d.class).toBe("Sword")
		end)

		it("treats NaN, infinity, fractions and wrong types as bad values", function()
			local d = SaveData.sanitize({ exp = 0 / 0, coins = math.huge, potions = "3", gear = "x", weapons = "Axe" }, rules)
			expect(d.exp).toBe(0)
			expect(d.coins).toBe(0)
			expect(d.potions).toBe(0)
			expect(d.gear.weapon).toBe(nil)
			expect(list(d.weapons)).toBe("Sword")
			expect(SaveData.sanitize({ coins = 12.9 }, rules).coins).toBe(12)
			expect(SaveData.sanitize("garbage", rules).coins).toBe(0)
		end)

		it("keeps an equipped weapon only if it is owned", function()
			expect(SaveData.sanitize({ weapons = { "Dagger" }, equipped = "Dagger" }, rules).equipped).toBe("Dagger")
			expect(SaveData.sanitize({ weapons = {}, equipped = "Dagger" }, rules).equipped).toBe("Sword")
		end)
	end)

	describe("SaveData versions", function()
		it("migrates the unversioned profile to version 1", function()
			local d, status = SaveData.load({ exp = 80, coins = 30, potions = 2, gear = { weapon = "HonedBlade" } }, rules)
			expect(status).toBe("ok")
			expect(d.exp).toBe(80)
			expect(d.coins).toBe(30)
			expect(d.potions).toBe(2)
			expect(d.gear.weapon).toBe("HonedBlade")
			expect(list(d.weapons)).toBe("Sword")
			local rec = SaveData.migrate({ exp = 1 })
			expect(rec.version).toBe(SaveData.VERSION)
		end)

		it("has a migration for every version below the current one", function()
			for v = 0, SaveData.VERSION - 1 do
				expect(SaveData.MIGRATIONS[v] ~= nil).toBe(true)
			end
		end)

		it("reads a record from a newer server but never writes over it", function()
			local newer = { version = SaveData.VERSION + 1, data = { coins = 500 } }
			local d, status = SaveData.load(newer, rules)
			expect(status).toBe("newer")
			expect(d.coins).toBe(500)
			local rec, s1 = SaveData.claim(newer, JOB, 10, rules)
			expect(rec).toBe(nil)
			expect(s1).toBe("newer")
			local rec2, s2 = SaveData.commit(newer, JOB, 10, d, true)
			expect(rec2).toBe(nil)
			expect(s2).toBe("newer")
		end)
	end)

	describe("SaveData session lock", function()
		local function saved(lock)
			return { version = 1, savedAt = 0, lock = lock, data = { coins = 40 } }
		end

		it("claims a new save and keeps its data", function()
			local rec, status = SaveData.claim(nil, JOB, 100, rules)
			expect(status).toBe("new")
			expect(rec.lock.job).toBe(JOB)
			expect(rec.lock.time).toBe(100)
			local rec2, s2 = SaveData.claim(saved(nil), JOB, 100, rules)
			expect(s2).toBe("ok")
			expect(rec2.data.coins).toBe(40)
		end)

		it("waits for another server's fresh lock and takes over a stale one", function()
			local rec, status = SaveData.claim(saved({ job = OTHER, time = 100 }), JOB, 100 + 60, rules)
			expect(rec).toBe(nil)
			expect(status).toBe("locked")
			rec, status = SaveData.claim(saved({ job = OTHER, time = 100 }), JOB, 100 + SaveData.LOCK_STALE, rules)
			expect(status).toBe("ok")
			expect(rec.lock.job).toBe(JOB)
			-- its own lock (a rejoin on the same server) and a broken lock are free
			expect(select(2, SaveData.claim(saved({ job = JOB, time = 100 }), JOB, 101, rules))).toBe("ok")
			expect(select(2, SaveData.claim(saved({ job = 5 }), JOB, 101, rules))).toBe("ok")
		end)

		it("lets a Studio test take over a lock left by an earlier Studio test", function()
			local s = SaveData.STUDIO_PREFIX
			expect(select(2, SaveData.claim(saved({ job = s .. "old", time = 100 }), s .. "new", 101, rules))).toBe("ok")
			expect(select(2, SaveData.claim(saved({ job = OTHER, time = 100 }), s .. "new", 101, rules))).toBe("locked")
		end)

		it("autosaves keep the lock, a release clears it", function()
			local d = SaveData.defaults(rules)
			d.coins = 9
			local rec = assert(SaveData.commit(saved({ job = JOB, time = 100 }), JOB, 220, d, false))
			expect(rec.lock.job).toBe(JOB)
			expect(rec.lock.time).toBe(220)
			expect(rec.savedAt).toBe(220)
			expect(rec.data.coins).toBe(9)
			local out = assert(SaveData.commit(rec, JOB, 300, d, true))
			expect(out.lock).toBe(nil)
		end)

		it("never writes once another server holds the lock", function()
			local rec, status = SaveData.commit(saved({ job = OTHER, time = 100 }), JOB, 120, SaveData.defaults(rules), true)
			expect(rec).toBe(nil)
			expect(status).toBe("lost")
		end)
	end)

	describe("SaveData retries", function()
		it("backs off 1, 2, 4, 8, 8 seconds", function()
			local waits = {}
			for a = 1, 5 do
				table.insert(waits, SaveData.backoff(a))
			end
			expect(table.concat(waits, ",")).toBe("1,2,4,8,8")
		end)

		it("stops at once on errors a retry won't fix", function()
			expect(SaveData.fatal("StudioAccessToApiServices: You must enable Studio access to API Services")).toBe(true)
			expect(SaveData.fatal("502: API Services rejected request with error. HTTP 403 (Forbidden)")).toBe(true)
			expect(SaveData.fatal("You must publish this place to the web to access DataStore.")).toBe(true)
			expect(SaveData.fatal("Studio access to APIs is not allowed.")).toBe(true)
			expect(SaveData.fatal("502: API Services rejected request with error. HTTP 500 (Internal Server Error)")).toBe(false)
			expect(SaveData.fatal("502: Request rejected, try again")).toBe(false)
			expect(SaveData.fatal("Request was throttled")).toBe(false)
		end)
	end)
end
