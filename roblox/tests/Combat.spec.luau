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
end
