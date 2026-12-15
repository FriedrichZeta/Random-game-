--!strict
local Combat = require("../src/shared/Logic/Combat")
local Balance = require("../src/shared/Balance")
local Guns = require("../src/shared/Guns")

local function v(x: number, y: number, z: number)
	return { X = x, Y = y, Z = z }
end

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	describe("Combat.damage", function()
		it("a head hit multiplies by crime.hsMul", function()
			expect(Combat.damage(22, true, Balance)).toBe(44)
		end)
		it("a body hit is the base damage", function()
			expect(Combat.damage(22, false, Balance)).toBe(22)
		end)
	end)

	describe("Combat.canFire", function()
		it("at 4/s is false 0.2 s after the last shot", function()
			expect(Combat.canFire(10, 10.2, 4)).toBe(false)
		end)
		it("at 4/s is true 0.23 s after the last shot (10% slack)", function()
			expect(Combat.canFire(10, 10.23, 4)).toBe(true)
		end)
		it("is true for the first shot", function()
			expect(Combat.canFire(-math.huge, 0, 4)).toBe(true)
		end)
	end)

	describe("Combat.validShot", function()
		local head = v(0, 5, 0)
		it("accepts an origin at the head and an aim in range", function()
			expect(Combat.validShot(v(1, 5, 0), v(0, 5, -100), head, 300)).toBe(true)
		end)
		it("rejects an origin 10 studs from the head", function()
			expect(Combat.validShot(v(10, 5, 0), v(0, 5, -100), head, 300)).toBe(false)
		end)
		it("rejects an aim past the range", function()
			expect(Combat.validShot(v(0, 5, 0), v(0, 5, -301), head, 300)).toBe(false)
		end)
		it("accepts an aim exactly at the range", function()
			expect(Combat.validShot(v(0, 5, 0), v(0, 5, -300), head, 300)).toBe(true)
		end)
	end)

	describe("Combat.shotOrigin", function()
		local head = v(0, 5, 0)
		it("keeps a muzzle 5.5 studs away for a standing shooter", function()
			local o, replaced = Combat.shotOrigin(v(0, 5, -5.5), head, 0)
			expect(o.Z).toBe(-5.5)
			expect(replaced).toBe(false)
		end)
		it("keeps a muzzle 9 studs from a lagging head while running (16 studs/s)", function()
			local _, replaced = Combat.shotOrigin(v(0, 5, -9), head, 16)
			expect(replaced).toBe(false)
		end)
		it("uses the head for a muzzle too far away, instead of dropping the shot", function()
			local o, replaced = Combat.shotOrigin(v(0, 5, -20), head, 16)
			expect(o).toBe(head)
			expect(replaced).toBe(true)
			expect(Combat.validShot(o, v(0, 5, -100), head, 300)).toBe(true)
		end)
		it("a 9-stud muzzle at 16 studs/s passes shotOrigin and validShot at that origin", function()
			local claimed = v(0, 5, -9)
			local o, replaced, allowance = Combat.shotOrigin(claimed, head, 16)
			expect(replaced).toBe(false)
			expect(o).toBe(claimed)
			expect(Combat.validShot(o, v(0, 5, -200), head, 300, allowance)).toBe(true)
		end)
		it("a 20-stud muzzle at 16 studs/s is not accepted at the claimed origin", function()
			local claimed = v(0, 5, -20)
			local o, replaced, allowance = Combat.shotOrigin(claimed, head, 16)
			expect(replaced).toBe(true)
			expect(o == claimed).toBe(false)
			expect(Combat.validShot(claimed, v(0, 5, -200), head, 300, allowance)).toBe(false)
			-- the shot itself still counts, from the head
			expect(Combat.validShot(o, v(0, 5, -200), head, 306, allowance)).toBe(true)
		end)
		it("validShot keeps the 6-stud bound when no allowance is passed", function()
			expect(Combat.validShot(v(0, 5, -9), v(0, 5, -100), head, 300)).toBe(false)
		end)
		it("never allows more than 14 studs, however fast", function()
			local _, replaced = Combat.shotOrigin(v(0, 5, -14.5), head, 500)
			expect(replaced).toBe(true)
		end)
	end)

	describe("Combat.friendly", function()
		it("is true when both are players", function()
			expect(Combat.friendly(true, true)).toBe(true)
		end)
		it("is false when the victim is not a player", function()
			expect(Combat.friendly(true, false)).toBe(false)
		end)
	end)

	describe("Guns", function()
		it("pistol kills a 60 hp townsperson in 3 body shots, 2 with a head shot", function()
			local d = Guns.pistol.dmg
			expect(3 * d >= Balance.crime.hp and 2 * d < Balance.crime.hp).toBe(true)
			expect(Combat.damage(d, true, Balance) + d >= Balance.crime.hp).toBe(true)
		end)
		it("rifle fires faster than the pistol and holds more", function()
			expect(Guns.rifle.rate > Guns.pistol.rate and Guns.rifle.mag > Guns.pistol.mag).toBe(true)
		end)
	end)
	describe("Combat.canFireAfter (one shot floor across guns)", function()
		it("allows the first shot", function()
			expect(Combat.canFireAfter(nil, 5)).toBe(true)
		end)
		it("after a pistol shot, no gun fires before the pistol's own gap", function()
			local prev = { at = 10, rate = Guns.pistol.rate }
			-- swapping to the rifle right after a pistol shot doesn't fire at rifle pace
			expect(Combat.canFireAfter(prev, 10 + 1 / Guns.rifle.rate)).toBe(false)
			expect(Combat.canFireAfter(prev, 10 + 1 / Guns.pistol.rate)).toBe(true)
		end)
		it("after a rifle shot, the rifle's gap (with the 10% slack)", function()
			local prev = { at = 0, rate = Guns.rifle.rate }
			expect(Combat.canFireAfter(prev, 0.08)).toBe(false)
			expect(Combat.canFireAfter(prev, 0.101)).toBe(true)
		end)
		it("alternating guns never beats the better gun's damage per second", function()
			local function dps(seq: { string }): number
				local t, prev, dmg = 0, nil :: any, 0
				for i = 1, 200 do
					local id = seq[(i - 1) % #seq + 1]
					while not Combat.canFireAfter(prev, t) do
						t += 0.001
					end
					dmg += Guns[id].dmg
					prev = { at = t, rate = Guns[id].rate }
				end
				return dmg / t
			end
			local best = math.max(Guns.pistol.dmg * Guns.pistol.rate, Guns.rifle.dmg * Guns.rifle.rate)
			expect(dps({ "pistol", "rifle" }) <= best / 0.9 + 0.01).toBe(true)
		end)
	end)
end
