--!strict
local Balance = require("../src/shared/Balance")
local DayCycle = require("../src/shared/Logic/DayCycle")
local LookLighting = require("../src/shared/LookLighting")

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect
	local cfg = Balance.dayNight

	describe("DayCycle.isNight", function()
		it("lights are on from 18.6 to 5.6", function()
			expect(DayCycle.isNight(18.6, cfg)).toBe(true)
			expect(DayCycle.isNight(23, cfg)).toBe(true)
			expect(DayCycle.isNight(5.59, cfg)).toBe(true)
			expect(DayCycle.isNight(5.6, cfg)).toBe(false)
			expect(DayCycle.isNight(13, cfg)).toBe(false)
			expect(DayCycle.isNight(18.59, cfg)).toBe(false)
		end)
	end)

	describe("DayCycle.advance", function()
		it("one full cycle is 16 minutes and comes back to the start", function()
			local clock = cfg.startClock
			for _ = 1, 960 * 10 do
				clock = DayCycle.advance(clock, 0.1, cfg)
			end
			expect(clock).toBeNear(cfg.startClock, 1e-6)
		end)
		it("spends 8 minutes in day and 8 in night", function()
			local clock = cfg.startClock
			local night = 0
			for _ = 1, 960 * 10 do
				clock = DayCycle.advance(clock, 0.1, cfg)
				if DayCycle.isNight(clock, cfg) then
					night += 0.1
				end
			end
			expect(night).toBeNear(480, 0.5)
		end)
		it("wraps past midnight", function()
			local clock = DayCycle.advance(23.99, 10, cfg)
			expect(clock).toBeBetween(0, 1)
		end)
		it("a big step crosses both boundaries correctly", function()
			-- from lights-on at 18.6, 480 s of night lands on lights-off at 5.6
			expect(DayCycle.advance(18.6, 480, cfg)).toBeNear(5.6, 1e-6)
			expect(DayCycle.advance(5.6, 480, cfg)).toBeNear(18.6, 1e-6)
		end)
	end)

	describe("DayCycle.weights", function()
		it("is pure day at 13, pure dusk at 18.2, pure night at 22 and 3", function()
			local d, k, n = DayCycle.weights(13)
			expect(d).toBe(1)
			d, k, n = DayCycle.weights(18.2)
			expect(k).toBeNear(1, 1e-9)
			d, k, n = DayCycle.weights(22)
			expect(n).toBe(1)
			d, k, n = DayCycle.weights(3)
			expect(n).toBe(1)
		end)
		it("always sums to 1", function()
			for c = 0, 23.9, 0.1 do
				local d, k, n = DayCycle.weights(c)
				expect(d + k + n).toBeNear(1, 1e-9)
				expect(d).toBeBetween(0, 1)
				expect(k).toBeBetween(0, 1)
				expect(n).toBeBetween(0, 1)
			end
		end)
	end)

	describe("DayCycle.blend", function()
		it("gives the look notes keyframe values", function()
			local day = DayCycle.blend(LookLighting, 13)
			expect(day.Brightness).toBeNear(2.2, 1e-9)
			expect(day.Ambient.r).toBeNear(92, 1e-9)
			local night = DayCycle.blend(LookLighting, 22)
			expect(night.Brightness).toBeNear(1.0, 1e-9)
			expect(night.AtmosphereColor.b).toBeNear(36, 1e-9)
			expect(night.AsphaltReflectance).toBeNear(0.06, 1e-9)
		end)
		it("is halfway between day and dusk at the middle of the ramp", function()
			local v = DayCycle.blend(LookLighting, (16.5 + 18.2) / 2)
			expect(v.Brightness).toBeNear((2.2 + 1.6) / 2, 1e-9)
		end)
	end)
end
