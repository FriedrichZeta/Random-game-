--!strict
-- Level curve and rewards (look notes 4.3, 4.6).
local Progression = require("../src/shared/Logic/Progression")

-- Look notes 4.6, one row per level: EXP to next, cumulative, max health, hit 1, hit 3,
-- hits to kill a Grunt (45), hits to kill an Archer (30).
local TABLE = {
	{ 30, 0, 100, 10, 16, 4, 3 },
	{ 50, 30, 112, 11, 17, 4, 3 },
	{ 80, 80, 124, 12, 19, 4, 3 },
	{ 120, 160, 136, 12, 20, 4, 3 },
	{ 170, 280, 148, 13, 21, 3, 3 },
	{ 230, 450, 160, 14, 22, 3, 3 },
	{ 300, 680, 172, 15, 24, 3, 2 },
	{ 380, 980, 184, 16, 25, 3, 2 },
	{ 470, 1360, 196, 16, 26, 3, 2 },
	{ nil, 1830, 208, 17, 28, 3, 2 },
}

local function hitsToKill(level: number, health: number): number
	local seq = { 1, 2, 3 }
	local total, n = 0, 0
	while total < health do
		n += 1
		total += Progression.damage(level, seq[(n - 1) % 3 + 1])
	end
	return n
end

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	describe("Progression curve", function()
		it("matches the look-notes table at every level", function()
			for level, row in TABLE do
				expect(Progression.expToNext(level)).toBe(row[1])
				expect(Progression.cumulativeExp(level)).toBe(row[2])
				expect(Progression.maxHealth(level)).toBe(row[3])
				expect(Progression.damage(level, 1)).toBe(row[4])
				expect(Progression.damage(level, 2)).toBe(row[4])
				expect(Progression.damage(level, 3)).toBe(row[5])
				expect(hitsToKill(level, 45)).toBe(row[6])
				expect(hitsToKill(level, 30)).toBe(row[7])
			end
		end)

		it("maps total EXP to a level, capped at 10", function()
			expect(Progression.levelForExp(0)).toBe(1)
			expect(Progression.levelForExp(29)).toBe(1)
			expect(Progression.levelForExp(30)).toBe(2)
			expect(Progression.levelForExp(1829)).toBe(9)
			expect(Progression.levelForExp(1830)).toBe(10)
			expect(Progression.levelForExp(99999)).toBe(10)
			expect(Progression.levelForExp(-5)).toBe(1)
		end)

		it("reports progress inside the current level", function()
			local level, into, need = Progression.progress(95)
			expect(level).toBe(3)
			expect(into).toBe(15)
			expect(need).toBe(80)
			local l10, i10, n10 = Progression.progress(5000)
			expect(l10).toBe(10)
			expect(i10).toBe(0)
			expect(n10).toBe(nil)
		end)
	end)

	describe("Progression rewards", function()
		it("pays the enemy table", function()
			expect(Progression.reward("Grunt").exp).toBe(12)
			expect(Progression.reward("Grunt").coins).toBe(3)
			expect(Progression.reward("Archer").exp).toBe(18)
			expect(Progression.reward("Archer").coins).toBe(5)
			expect(Progression.reward("Dummy")).toBe(nil)
		end)

		it("needs 3 Grunts or 2 Archers for the first level", function()
			expect(Progression.levelForExp(2 * 12)).toBe(1)
			expect(Progression.levelForExp(3 * 12)).toBe(2)
			expect(Progression.levelForExp(2 * 18)).toBe(2)
		end)

		it("shares EXP with everyone who dealt at least 20% of the health", function()
			local earners = Progression.earners({ a = 30, b = 9, c = 6 }, 45)
			table.sort(earners)
			expect(#earners).toBe(2)
			expect(earners[1]).toBe("a")
			expect(earners[2]).toBe("b")
		end)

		it("starts a profile at level 1 with empty gear slots", function()
			local p = Progression.newProfile()
			expect(p.exp).toBe(0)
			expect(p.coins).toBe(0)
			expect(p.gear.weapon).toBe(nil)
			expect(p.gear.armour).toBe(nil)
			expect(Progression.levelForExp(p.exp)).toBe(1)
		end)
	end)
end
