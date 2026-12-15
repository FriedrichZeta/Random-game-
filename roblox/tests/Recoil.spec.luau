-- Tests for the pure camera recoil and hand kick (src/shared/Logic/Recoil.luau).

local Recoil = require("../src/shared/Logic/Recoil")
local Guns = require("../src/shared/Guns")

local FRAMES = { 1 / 240, 1 / 120, 1 / 60, 1 / 30, 1 / 20 }

-- the same per-gun cap table as the notes (section 3.1)
local CAPS = { pistol = 3.0, revolver = 6.0, smg = 3.5, shotgun = 7.0, ar = 3.5, sniper = 8.0, plasma = 2.5, rocket = 9.0 }

local function state_target(s)
	return s.targetPitch
end

-- run `seconds` of frames of length dt with a shot every `interval` (nil: one shot at 0);
-- returns total camera pitch/yaw turned, the peak offset, and the state
local function run(recoil, dt, seconds, interval, rnd)
	local s = Recoil.new()
	local sumP, sumY, peak, peakTarget = 0, 0, 0, 0
	local nextShot = 0
	local t = 0
	local n = math.floor(seconds / dt + 0.5)
	for _ = 1, n do
		if t >= nextShot - 1e-9 and (interval ~= nil or nextShot == 0) and nextShot <= seconds then
			Recoil.kick(s, recoil, rnd())
			peakTarget = math.max(peakTarget, state_target(s))
			nextShot = if interval then nextShot + interval else math.huge
		end
		local dp, dy = Recoil.step(s, recoil, dt)
		sumP += dp
		sumY += dy
		peak = math.max(peak, math.abs(sumP))
		t += dt
	end
	return sumP, sumY, peak, s, peakTarget
end

local function lcg(seed)
	local v = seed
	return function()
		v = (v * 1103515245 + 12345) % 2147483648
		return v / 2147483648
	end
end

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	describe("Recoil camera model", function()
		it("never lets the camera climb past the cap, on any gun or frame rate", function()
			for id, cap in CAPS do
				local gun = Guns[id]
				for _, dt in FRAMES do
					-- hold the trigger as long as it takes to be steady, then some more
					local _, _, peak = run(gun.recoil, dt, 6, gun.interval, lcg(11))
					expect(peak <= cap + 1e-9).toBe(true)
				end
			end
		end)

		it("caps the target even with many kicks at once", function()
			local s = Recoil.new()
			local r = Guns.sniper.recoil
			for _ = 1, 20 do
				Recoil.kick(s, r, 0.5)
			end
			expect(s.targetPitch).toBe(r.cap)
		end)

		it("recovers: the offset converges back to zero and the loop goes idle", function()
			for id, _ in CAPS do
				local r = Guns[id].recoil
				for _, dt in FRAMES do
					local sumP, sumY, _, s = run(r, dt, 6, Guns[id].interval, lcg(5))
					-- 6 s of fire, then let go and wait 12 tau
					for _ = 1, math.ceil(12 * r.tau / dt) + 50 do
						local dp, dy = Recoil.step(s, r, dt)
						sumP += dp
						sumY += dy
					end
					expect(math.abs(sumP)).toBeNear(0, 1e-3)
					expect(math.abs(sumY)).toBeNear(0, 1e-3)
					expect(Recoil.idle(s)).toBe(true)
				end
			end
		end)

		it("outputs deltas that sum to the current offset, never reading the camera back", function()
			local r = Guns.ar.recoil
			local s = Recoil.new()
			local sumP, sumY = 0, 0
			local rnd = lcg(3)
			for i = 1, 400 do
				if i % 6 == 1 then
					Recoil.kick(s, r, rnd())
				end
				local dp, dy = Recoil.step(s, r, 1 / 60)
				sumP += dp
				sumY += dy
				expect(sumP).toBeNear(s.pitch, 1e-9)
				expect(sumY).toBeNear(s.yaw, 1e-9)
			end
		end)

		it("one kick lifts by a good part of the kick and then drops back (no drift)", function()
			local r = Guns.pistol.recoil
			local _, _, peak = run(r, 1 / 60, 1, nil, function()
				return 0.5
			end)
			expect(peak).toBeBetween(0.4 * r.kick, r.kick)
		end)

		it("is frame-rate independent from 1/240 s to 1/20 s", function()
			for id, _ in CAPS do
				local r = Guns[id].recoil
				local ref = nil
				for _, dt in FRAMES do
					-- one kick at 0, compare the offset after 0.2 s (a common time for all dt)
					local s = Recoil.new()
					Recoil.kick(s, r, 0.9)
					local steps = math.floor(0.2 / dt + 0.5)
					for _ = 1, steps do
						Recoil.step(s, r, dt)
					end
					if ref == nil then
						ref = { s.pitch, s.yaw }
					else
						expect(s.pitch).toBeNear(ref[1], 1e-9)
						expect(s.yaw).toBeNear(ref[2], 1e-9)
					end
				end
			end
		end)

		it("held full auto stays near the notes' steady state, not at the cap", function()
			-- the target just after a kick settles at kick / (1 - exp(-interval / tau)):
			-- SMG 1.1 degrees, AR 1.2, Plasma 0.6 (notes, 3.1); the camera lags behind it
			local expectSteady = { smg = 1.1, ar = 1.2, plasma = 0.6 }
			for id, steady in expectSteady do
				local g = Guns[id]
				local _, _, peak, _, peakTarget = run(g.recoil, 1 / 120, 4, g.interval, function()
					return 0.5
				end)
				expect(peakTarget).toBeNear(steady, 0.1)
				expect(peak <= peakTarget).toBe(true)
				expect(peakTarget < CAPS[id]).toBe(true)
			end
		end)

		it("clamps a long frame to 0.1 s", function()
			local r = Guns.revolver.recoil
			local a, b = Recoil.new(), Recoil.new()
			Recoil.kick(a, r, 0.7)
			Recoil.kick(b, r, 0.7)
			local da = Recoil.step(a, r, 5)
			local db = Recoil.step(b, r, 0.1)
			expect(da).toBe(db)
			expect(Recoil.step(a, r, 0)).toBe(0)
		end)

		it("jitters sideways in both directions, within yawJ", function()
			local r = Guns.smg.recoil
			local s = Recoil.new()
			Recoil.kick(s, r, 0)
			expect(s.targetYaw).toBeNear(-r.yawJ, 1e-12)
			Recoil.kick(s, r, 0.999999)
			expect(math.abs(s.targetYaw) <= 2 * r.yawJ).toBe(true)
			local t2 = Recoil.new()
			Recoil.kick(t2, r, 1 - 1e-9)
			expect(t2.targetYaw).toBeNear(r.yawJ, 1e-6)
		end)
	end)

	describe("Recoil hand kick", function()
		it("flicks back and lifts, then returns to rest within T", function()
			for _, id in Guns.ORDER do
				local hk = Guns[id].handKick
				local back0, up0 = Recoil.handOffset(1, hk)
				expect(back0).toBe(hk.back)
				expect(up0).toBe(hk.up)
				local k = 1
				local frames = 0
				while k > 0 do
					k = Recoil.handDecay(k, 1 / 60, hk.T)
					frames += 1
					expect(frames < 200).toBe(true)
				end
				local back, up = Recoil.handOffset(k, hk)
				expect(back).toBe(0)
				expect(up).toBe(0)
				expect(frames / 60 <= hk.T + 1 / 60).toBe(true)
			end
		end)

		it("returns before the next shot of every gun", function()
			for _, id in Guns.ORDER do
				local g = Guns[id]
				expect(g.handKick.T <= g.interval + 1e-9).toBe(true)
			end
		end)

		it("eases out (the flick is sharpest at the start)", function()
			local hk = Guns.shotgun.handKick
			local b1 = Recoil.handOffset(1, hk)
			local b2 = Recoil.handOffset(0.5, hk)
			expect(b2).toBeNear(b1 * 0.25, 1e-12)
		end)
	end)

	describe("Recoil explosion shake", function()
		it("is full strength at the blast, none at 45 studs", function()
			expect(Recoil.shakeAmplitude(0)).toBeNear(1.6, 1e-12)
			expect(Recoil.shakeAmplitude(22.5)).toBeNear(0.8, 1e-12)
			expect(Recoil.shakeAmplitude(45)).toBe(0)
			expect(Recoil.shakeAmplitude(100)).toBe(0)
		end)

		it("lasts 0.5 s and its per-frame deltas sum to zero", function()
			for _, dt in FRAMES do
				local lastP, lastY, sumP, sumY = 0, 0, 0, 0
				local tm = 0
				for _ = 1, math.floor(0.8 / dt) do
					local p, y = Recoil.shakeOffset(tm, 1.6)
					sumP += p - lastP
					sumY += y - lastY
					lastP, lastY = p, y
					tm += dt
				end
				expect(sumP).toBeNear(0, 1e-9)
				expect(sumY).toBeNear(0, 1e-9)
			end
		end)

		it("stays within the amplitude", function()
			for i = 0, 100 do
				local p, y = Recoil.shakeOffset(i * 0.005, 1.6)
				expect(math.abs(p) <= 1.6).toBe(true)
				expect(math.abs(y) <= 1.6).toBe(true)
			end
		end)
	end)
end
