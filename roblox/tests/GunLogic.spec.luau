-- Tests for the pure gun rules (src/shared/Logic/GunLogic.luau) against the gun data
-- (src/shared/Guns.luau).

local GunLogic = require("../src/shared/Logic/GunLogic")
local Guns = require("../src/shared/Guns")
local ChestLogic = require("../src/shared/Logic/ChestLogic")

-- a deterministic rng from a fixed list, cycling
local function seq(values: { number }): () -> number
	local i = 0
	return function()
		i += 1
		return values[(i - 1) % #values + 1]
	end
end

-- a small linear congruential rng for many-sample checks
local function lcg(seed: number): () -> number
	local s = seed
	return function()
		s = (s * 1103515245 + 12345) % 2147483648
		return s / 2147483648
	end
end

local function angleBetween(ax, ay, az, bx, by, bz): number
	local dot = math.clamp(ax * bx + ay * by + az * bz, -1, 1)
	return math.deg(math.acos(dot))
end

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect
	local pistol, shotgun, rocket, smg = Guns.pistol, Guns.shotgun, Guns.rocket, Guns.smg

	describe("Guns data", function()
		it("has all 8 chest weapons under their exact names", function()
			expect(#Guns.ORDER).toBe(8)
			for _, w in ChestLogic.WEAPONS do
				local g = Guns.byName[w.name]
				expect(g ~= nil).toBe(true)
				expect(g.name).toBe(w.name)
			end
		end)

		it("has the stat table values", function()
			expect(pistol.damage).toBe(24)
			expect(pistol.mag).toBe(12)
			expect(pistol.reserve).toBe(120)
			expect(Guns.revolver.damage).toBe(58)
			expect(Guns.sniper.damage).toBe(135)
			expect(Guns.sniper.headMult).toBe(2.5)
			expect(shotgun.pellets).toBe(8)
			expect(shotgun.damage).toBe(12)
			expect(Guns.plasma.mag).toBe(40)
			expect(rocket.mag).toBe(1)
			expect(rocket.reserve).toBe(8)
			expect(Guns.ar.auto).toBe(true)
			expect(Guns.smg.auto).toBe(true)
			expect(pistol.auto).toBe(false)
		end)

		it("keeps rate and interval consistent", function()
			for _, id in Guns.ORDER do
				local g = Guns[id]
				if id ~= "rocket" then
					expect(math.abs(1 / g.rate - g.interval) / g.interval < 0.1).toBe(true) -- the notes round the shotgun's 1.1/s
				end
				expect(g.interval > 0).toBe(true)
				expect(g.recoil.cap > g.recoil.kick).toBe(true)
				-- each hand kick returns before the next shot
				expect(g.handKick.T <= g.interval + 1e-9).toBe(true)
				expect(g.flash.life <= g.interval + 1e-9).toBe(true)
				expect(g.sounds.shot ~= "").toBe(true)
				expect(g.sounds.reload ~= "").toBe(true)
			end
		end)
	end)

	describe("fire interval", function()
		it("allows a shot at the interval and 15% early, refuses sooner", function()
			expect(GunLogic.canFire(1.25, 1.0, 0.25)).toBe(true)
			expect(GunLogic.canFire(1.2126, 1.0, 0.25)).toBe(true) -- just over 85%
			expect(GunLogic.canFire(1.2, 1.0, 0.25)).toBe(false)
			expect(GunLogic.canFire(1.0, 1.0, 0.25)).toBe(false)
		end)

		it("allows the first shot ever", function()
			expect(GunLogic.canFire(0, -math.huge, 5)).toBe(true)
		end)

		it("holds a full-auto SMG to its rate", function()
			local s = GunLogic.newAmmo(smg)
			local fired = 0
			-- try to shoot every 10 ms for one second
			for i = 0, 100 do
				local r
				s, r = GunLogic.fire(s, smg, i * 0.01)
				if r == "ok" then
					fired += 1
				end
			end
			expect(fired >= 13).toBe(true)
			expect(fired <= 16).toBe(true) -- 14/s plus the tolerance
		end)

		it("a refused shot does not push the next legal one away", function()
			local s = GunLogic.newAmmo(pistol)
			s = GunLogic.fire(s, pistol, 0)
			local s2, r = GunLogic.fire(s, pistol, 0.1)
			expect(r).toBe("rate")
			expect(s2.lastShot).toBe(0)
			local _, r2 = GunLogic.fire(s2, pistol, 0.25)
			expect(r2).toBe("ok")
		end)
	end)

	describe("ammo and reload state machine", function()
		it("starts full", function()
			local s = GunLogic.newAmmo(pistol)
			expect(s.mag).toBe(12)
			expect(s.reserve).toBe(120)
			expect(GunLogic.isReloading(s)).toBe(false)
		end)

		it("fires one round per shot", function()
			local s = GunLogic.newAmmo(pistol)
			local r
			s, r = GunLogic.fire(s, pistol, 0)
			expect(r).toBe("ok")
			expect(s.mag).toBe(11)
			expect(s.reserve).toBe(120)
		end)

		it("refuses to fire with 0 ammo and never goes negative", function()
			local s = { mag = 0, reserve = 50, lastShot = -math.huge }
			for i = 1, 5 do
				local r
				s, r = GunLogic.fire(s, pistol, i)
				expect(r).toBe("empty")
				expect(s.mag).toBe(0)
			end
			expect(s.reserve).toBe(50)
		end)

		it("empties the magazine then reports empty", function()
			local s = GunLogic.newAmmo(Guns.revolver)
			for i = 1, 6 do
				local r
				s, r = GunLogic.fire(s, Guns.revolver, i)
				expect(r).toBe("ok")
			end
			local _, r = GunLogic.fire(s, Guns.revolver, 10)
			expect(r).toBe("empty")
		end)

		it("rejects shots while reloading", function()
			local s = { mag = 3, reserve = 50, lastShot = -math.huge }
			s = GunLogic.startReload(s, pistol, 10)
			local s2, r = GunLogic.fire(s, pistol, 10.5)
			expect(r).toBe("reloading")
			expect(s2.mag).toBe(3)
		end)

		it("refills the magazine at the end of the reload, not before", function()
			local s = { mag = 3, reserve = 50, lastShot = -math.huge }
			local r
			s, r = GunLogic.startReload(s, pistol, 10)
			expect(r).toBe("ok")
			expect(s.reloadEnd).toBeNear(11.3, 1e-9)
			s = GunLogic.updateReload(s, pistol, 11.2)
			expect(s.mag).toBe(3)
			expect(GunLogic.isReloading(s)).toBe(true)
			s = GunLogic.updateReload(s, pistol, 11.3)
			expect(s.mag).toBe(12)
			expect(s.reserve).toBe(41)
			expect(GunLogic.isReloading(s)).toBe(false)
		end)

		it("only takes what the reserve has", function()
			local s = { mag = 2, reserve = 4, lastShot = -math.huge }
			s = GunLogic.startReload(s, pistol, 0)
			s = GunLogic.updateReload(s, pistol, 5)
			expect(s.mag).toBe(6)
			expect(s.reserve).toBe(0)
		end)

		it("refuses a reload on a full magazine, with no reserve, or while reloading", function()
			local full = GunLogic.newAmmo(pistol)
			local _, r = GunLogic.startReload(full, pistol, 0)
			expect(r).toBe("full")
			local dry = { mag = 0, reserve = 0, lastShot = -math.huge }
			_, r = GunLogic.startReload(dry, pistol, 0)
			expect(r).toBe("noReserve")
			local busy = GunLogic.startReload({ mag = 1, reserve = 9, lastShot = 0 }, pistol, 0)
			_, r = GunLogic.startReload(busy, pistol, 0.5)
			expect(r).toBe("reloading")
		end)

		it("a rocket is a magazine of one, reloaded from the 8 spares", function()
			local s = GunLogic.newAmmo(rocket)
			expect(s.mag).toBe(1)
			local r
			s, r = GunLogic.fire(s, rocket, 0)
			expect(r).toBe("ok")
			expect(s.mag).toBe(0)
			s = GunLogic.startReload(s, rocket, 0.1)
			expect(s.reloadEnd).toBeNear(2.9, 1e-9)
			s = GunLogic.updateReload(s, rocket, 2.9)
			expect(s.mag).toBe(1)
			expect(s.reserve).toBe(7)
		end)

		it("does not mutate the state it is given", function()
			local s = { mag = 3, reserve = 50, lastShot = -math.huge }
			GunLogic.fire(s, pistol, 0)
			GunLogic.startReload(s, pistol, 0)
			expect(s.mag).toBe(3)
			expect(s.reloadEnd).toBe(nil)
		end)
	end)

	describe("shotgun shell-by-shell reload", function()
		it("takes the whole 3.2 s from empty", function()
			expect(GunLogic.reloadDuration(shotgun, 0)).toBeNear(3.18, 1e-9)
		end)

		it("takes less for fewer missing shells and never more than 3.2 s", function()
			expect(GunLogic.reloadDuration(shotgun, 5)).toBeNear(0.4 + 0.38 + 0.5, 1e-9)
			expect(GunLogic.reloadDuration(shotgun, 3) < GunLogic.reloadDuration(shotgun, 1)).toBe(true)
			for m = 0, 5 do
				expect(GunLogic.reloadDuration(shotgun, m) <= shotgun.reload).toBe(true)
			end
		end)

		it("uses the fixed time for every other gun", function()
			expect(GunLogic.reloadDuration(pistol, 11)).toBe(1.3)
			expect(GunLogic.reloadDuration(Guns.ar, 0)).toBe(2.0)
		end)

		it("shows a shell more every 0.38 s after the 0.4 s open", function()
			expect(GunLogic.shellsShown(shotgun, 0, 0.3)).toBe(0)
			expect(GunLogic.shellsShown(shotgun, 0, 0.4 + 0.38)).toBe(1)
			expect(GunLogic.shellsShown(shotgun, 0, 0.4 + 0.38 * 3 + 0.01)).toBe(3)
			expect(GunLogic.shellsShown(shotgun, 4, 10)).toBe(6)
			expect(GunLogic.shellsShown(pistol, 5, 1)).toBe(5)
		end)

		it("tops all shells up at the end", function()
			local s = { mag = 1, reserve = 42, lastShot = -math.huge }
			s = GunLogic.startReload(s, shotgun, 0)
			s = GunLogic.updateReload(s, shotgun, 10)
			expect(s.mag).toBe(6)
			expect(s.reserve).toBe(37)
		end)

		it("a cancelled shotgun reload loads nothing, not even partly", function()
			local s = { mag = 1, reserve = 42, lastShot = -math.huge }
			s = GunLogic.startReload(s, shotgun, 0)
			-- three shells' worth of time has passed, then the player swaps away
			s = GunLogic.cancelReload(s)
			s = GunLogic.updateReload(s, shotgun, 50)
			expect(s.mag).toBe(1)
			expect(s.reserve).toBe(42)
		end)
	end)

	describe("reload cancelled by swap or death", function()
		it("cancel drops the reload and keeps the ammo as it was", function()
			local s = { mag = 4, reserve = 30, lastShot = -math.huge }
			s = GunLogic.startReload(s, pistol, 0)
			s = GunLogic.cancelReload(s)
			expect(GunLogic.isReloading(s)).toBe(false)
			expect(s.mag).toBe(4)
			expect(s.reserve).toBe(30)
		end)

		it("a cancelled reload does not finish later (reload while swapping)", function()
			local s = { mag = 4, reserve = 30, lastShot = -math.huge }
			s = GunLogic.startReload(s, pistol, 0)
			local ammo = { pistol = s, smg = GunLogic.newAmmo(smg) }
			ammo = GunLogic.swap(ammo, "pistol", "smg")
			-- way past the old reload end, and again after swapping back
			local p = GunLogic.updateReload(ammo.pistol, pistol, 99)
			expect(p.mag).toBe(4)
			expect(p.reserve).toBe(30)
			ammo = GunLogic.swap(ammo, "smg", "pistol")
			p = GunLogic.updateReload(ammo.pistol, pistol, 100)
			expect(p.mag).toBe(4)
			expect(GunLogic.isReloading(p)).toBe(false)
		end)

		it("can start a fresh reload after a cancel", function()
			local s = { mag = 4, reserve = 30, lastShot = -math.huge }
			s = GunLogic.cancelReload(GunLogic.startReload(s, pistol, 0))
			local r
			s, r = GunLogic.startReload(s, pistol, 5)
			expect(r).toBe("ok")
			expect(s.reloadEnd).toBeNear(6.3, 1e-9)
		end)

		it("cancel with no reload returns the same state", function()
			local s = GunLogic.newAmmo(pistol)
			expect(GunLogic.cancelReload(s)).toBe(s)
		end)

		it("death clears every gun", function()
			local ammo = { pistol = GunLogic.newAmmo(pistol), smg = GunLogic.newAmmo(smg) }
			local after = GunLogic.die(ammo)
			expect(next(after)).toBe(nil)
		end)
	end)

	describe("per-gun ammo kept across swaps", function()
		it("each gun keeps its own magazine and reserve", function()
			local ammo = { pistol = GunLogic.newAmmo(pistol), smg = GunLogic.newAmmo(smg) }
			local s, r = GunLogic.fire(ammo.pistol, pistol, 0)
			expect(r).toBe("ok")
			ammo.pistol = s
			ammo = GunLogic.swap(ammo, "pistol", "smg")
			for i = 1, 5 do
				s = GunLogic.fire(ammo.smg, smg, 1 + i * 0.1)
				ammo.smg = s
			end
			ammo = GunLogic.swap(ammo, "smg", "pistol")
			expect(ammo.pistol.mag).toBe(11)
			expect(ammo.pistol.reserve).toBe(120)
			expect(ammo.smg.mag).toBe(27)
			expect(ammo.smg.reserve).toBe(192)
		end)

		it("swapping leaves the other guns untouched, even one that is reloading", function()
			local rev = GunLogic.startReload({ mag = 2, reserve = 20, lastShot = -math.huge }, Guns.revolver, 0)
			local ammo = { pistol = GunLogic.newAmmo(pistol), revolver = rev, smg = GunLogic.newAmmo(smg) }
			local after = GunLogic.swap(ammo, "pistol", "smg")
			expect(after.revolver).toBe(rev)
			expect(after.smg).toBe(ammo.smg)
		end)

		it("does not change the table it is given and refuses a gun that is not carried", function()
			local ammo = { pistol = GunLogic.startReload({ mag = 1, reserve = 9, lastShot = 0 }, pistol, 0) }
			ammo.smg = GunLogic.newAmmo(smg)
			GunLogic.swap(ammo, "pistol", "smg")
			expect(GunLogic.isReloading(ammo.pistol)).toBe(true)
			local ok = pcall(GunLogic.swap, ammo, "pistol", "sniper")
			expect(ok).toBe(false)
		end)

		it("a gun refilled by the chest keeps its magazine and gets a full reserve", function()
			local s = { mag = 3, reserve = 5, lastShot = -math.huge }
			s = GunLogic.refillReserve(s, smg)
			expect(s.mag).toBe(3)
			expect(s.reserve).toBe(192)
		end)
	end)

	describe("loadout grants", function()
		it("adds a new gun while there is room", function()
			expect(GunLogic.grantPlan({}, "Pistol", nil).kind).toBe("add")
			expect(GunLogic.grantPlan({ "Pistol", "SMG" }, "Shotgun", "Pistol").kind).toBe("add")
		end)

		it("refills a gun that is already carried instead of duplicating it", function()
			expect(GunLogic.grantPlan({ "Pistol" }, "Pistol", "Pistol").kind).toBe("refill")
			expect(GunLogic.grantPlan({ "Pistol", "SMG", "Shotgun" }, "SMG", "Pistol").kind).toBe("refill")
		end)

		it("a 4th gun replaces the held one, the Pistol included", function()
			local plan = GunLogic.grantPlan({ "Pistol", "SMG", "Shotgun" }, "Sniper Rifle", "Pistol")
			expect(plan.kind).toBe("replace")
			expect(plan.replaced).toBe("Pistol")
			plan = GunLogic.grantPlan({ "Pistol", "SMG", "Shotgun" }, "Sniper Rifle", "Shotgun")
			expect(plan.replaced).toBe("Shotgun")
		end)

		it("replaces the last listed gun when nothing is held", function()
			local plan = GunLogic.grantPlan({ "Pistol", "SMG", "Shotgun" }, "Plasma Gun", nil)
			expect(plan.replaced).toBe("Shotgun")
			plan = GunLogic.grantPlan({ "Pistol", "SMG", "Shotgun" }, "Plasma Gun", "Something Else")
			expect(plan.replaced).toBe("Shotgun")
		end)

		it("never goes past 3 guns over a long run of grants", function()
			local owned = {}
			local names = { "Pistol", "Revolver", "SMG", "Shotgun", "Assault Rifle", "Sniper Rifle", "Plasma Gun" }
			for i = 1, 40 do
				local name = names[(i * 3) % #names + 1]
				local held = owned[1]
				local plan = GunLogic.grantPlan(owned, name, held)
				if plan.kind == "add" then
					table.insert(owned, name)
				elseif plan.kind == "replace" then
					local at = table.find(owned, plan.replaced) :: number
					owned[at] = name
				end
				expect(#owned <= 3).toBe(true)
				local seen = {}
				for _, n in owned do
					expect(seen[n]).toBe(nil)
					seen[n] = true
				end
			end
		end)
	end)

	describe("spread cone sampling", function()
		it("adds the move bloom with speed and in the air", function()
			expect(GunLogic.currentSpread(pistol, 0, false)).toBe(1.0)
			expect(GunLogic.currentSpread(pistol, 16, false)).toBe(2.0)
			expect(GunLogic.currentSpread(pistol, 8, false)).toBeNear(1.5, 1e-9)
			expect(GunLogic.currentSpread(pistol, 40, false)).toBe(2.0) -- capped at walk speed
			expect(GunLogic.currentSpread(pistol, 16, true)).toBe(3.0)
			expect(GunLogic.currentSpread(rocket, 16, true)).toBe(0)
		end)

		it("gives a zero offset for a zero draw", function()
			local x, y = GunLogic.spreadSample(seq({ 0, 0 }), 5)
			expect(x).toBeNear(0, 1e-9)
			expect(y).toBeNear(0, 1e-9)
		end)

		it("reaches the edge of the cone and no further", function()
			local x, y = GunLogic.spreadSample(seq({ 0.999999, 0 }), 5)
			expect(x).toBeNear(5, 0.01)
			expect(y).toBeNear(0, 1e-6)
			local rng = lcg(7)
			for _ = 1, 2000 do
				local sx, sy = GunLogic.spreadSample(rng, 3)
				expect(math.sqrt(sx * sx + sy * sy) <= 3 + 1e-9).toBe(true)
			end
		end)

		it("is uniform over the disc (a quarter of the samples in the inner half radius)", function()
			local rng = lcg(11)
			local inner, n = 0, 8000
			for _ = 1, n do
				local sx, sy = GunLogic.spreadSample(rng, 4)
				if math.sqrt(sx * sx + sy * sy) <= 2 then
					inner += 1
				end
			end
			expect(inner / n).toBeBetween(0.22, 0.28)
		end)

		it("keeps cone directions unit length and inside the cone", function()
			local rng = lcg(3)
			for _, aim in { { 0, 0, -1 }, { 1, 0, 0 }, { 0, 1, 0 }, { 0, -1, 0 }, { 0.6, 0.0, -0.8 } } do
				for _ = 1, 300 do
					local x, y, z = GunLogic.coneDirection(aim[1], aim[2], aim[3], rng, 5)
					expect(math.sqrt(x * x + y * y + z * z)).toBeNear(1, 1e-9)
					expect(angleBetween(x, y, z, aim[1], aim[2], aim[3]) <= 5 + 1e-6).toBe(true)
				end
			end
		end)

		it("a zero-degree cone is the aim itself (the rocket)", function()
			local x, y, z = GunLogic.coneDirection(0, 0, -1, lcg(1), 0)
			expect(x).toBeNear(0, 1e-9)
			expect(y).toBeNear(0, 1e-9)
			expect(z).toBeNear(-1, 1e-9)
		end)
	end)

	describe("shotgun pellet fan", function()
		it("makes 8 unit pellets inside the 5 degree cone", function()
			local rng = lcg(5)
			for _ = 1, 200 do
				local fan = GunLogic.pelletFan(0, 0, -1, rng, shotgun.spread, shotgun.pellets)
				expect(#fan).toBe(8)
				for _, p in fan do
					expect(math.sqrt(p[1] ^ 2 + p[2] ^ 2 + p[3] ^ 2)).toBeNear(1, 1e-9)
					expect(angleBetween(p[1], p[2], p[3], 0, 0, -1) <= 5 + 1e-6).toBe(true)
				end
			end
		end)

		it("spreads the pellets around the aim instead of clumping them on one side", function()
			local rng = lcg(9)
			for _ = 1, 100 do
				local fan = GunLogic.pelletFan(0, 0, -1, rng, 5, 8)
				local sx, sy = 0, 0
				local left, right, up, down = false, false, false, false
				for _, p in fan do
					sx += p[1]
					sy += p[2]
					left = left or p[1] < 0
					right = right or p[1] > 0
					up = up or p[2] > 0
					down = down or p[2] < 0
				end
				expect(left and right and up and down).toBe(true)
			end
		end)

		it("is deterministic for the same rng and gives different pellets", function()
			local a = GunLogic.pelletFan(0, 0, -1, lcg(2), 5, 8)
			local b = GunLogic.pelletFan(0, 0, -1, lcg(2), 5, 8)
			for i = 1, 8 do
				expect(a[i][1]).toBe(b[i][1])
				expect(a[i][2]).toBe(b[i][2])
			end
			expect(a[1][1] ~= a[2][1] or a[1][2] ~= a[2][2]).toBe(true)
		end)

		it("falls off with distance: full to 20, 35% at 60, nothing past", function()
			expect(GunLogic.pelletDamage(shotgun, 5)).toBe(12)
			expect(GunLogic.pelletDamage(shotgun, 20)).toBe(12)
			expect(GunLogic.pelletDamage(shotgun, 40)).toBeNear(12 * (1 - 0.65 * 0.5), 1e-9)
			expect(GunLogic.pelletDamage(shotgun, 60)).toBeNear(12 * 0.35, 1e-9)
			expect(GunLogic.pelletDamage(shotgun, 60.5)).toBe(0)
			expect(GunLogic.pelletDamage(pistol, 100)).toBe(24)
		end)

		it("takes two close shots to kill 120 HP and applies the head multiplier", function()
			local perShot = shotgun.pellets * GunLogic.pelletDamage(shotgun, 10)
			expect(perShot).toBe(96)
			expect(perShot * 2 >= 120).toBe(true)
			expect(GunLogic.hitDamage(pistol, 10, true)).toBe(48)
			expect(GunLogic.hitDamage(pistol, 10, false)).toBe(24)
			expect(GunLogic.hitDamage(Guns.sniper, 100, true)).toBeNear(337.5, 1e-9)
			expect(GunLogic.hitDamage(shotgun, 10, true)).toBe(18)
		end)
	end)

	describe("rocket splash", function()
		local r = rocket.rocket

		it("is 140 at the centre, 35 at the edge, 0 beyond the 14 stud radius", function()
			expect(GunLogic.splashDamage(r, 0, "zombie")).toBe(140)
			expect(GunLogic.splashDamage(r, 14, "zombie")).toBeNear(35, 1e-9)
			expect(GunLogic.splashDamage(r, 7, "zombie")).toBeNear(140 * (1 - 0.75 * 0.5), 1e-9)
			expect(GunLogic.splashDamage(r, 14.01, "zombie")).toBe(0)
		end)

		it("falls steadily with distance", function()
			local last = math.huge
			for d = 0, 14 do
				local v = GunLogic.splashDamage(r, d, "zombie")
				expect(v < last).toBe(true)
				last = v
			end
		end)

		it("never hurts other players (no friendly fire)", function()
			for _, d in { 0, 3, 14 } do
				expect(GunLogic.splashDamage(r, d, "player")).toBe(0)
			end
		end)

		it("hurts the shooter for 30%, capped at 40, never lethal at full health", function()
			expect(GunLogic.splashDamage(r, 0, "shooter")).toBe(40)
			expect(GunLogic.splashDamage(r, 14, "shooter")).toBeNear(10.5, 1e-9)
			expect(GunLogic.splashDamage(r, 20, "shooter")).toBe(0)
			for d = 0, 14 do
				expect(GunLogic.splashDamage(r, d, "shooter") < 100).toBe(true)
			end
		end)

		it("halves the blast of an unarmed rocket and spares the shooter", function()
			local scale, hurtsShooter = GunLogic.explosionScale(r, 3)
			expect(scale).toBe(0.5)
			expect(hurtsShooter).toBe(false)
			expect(GunLogic.splashDamage(r, 0, "zombie", scale)).toBe(70)
			scale, hurtsShooter = GunLogic.explosionScale(r, 6)
			expect(scale).toBe(1)
			expect(hurtsShooter).toBe(true)
		end)

		it("allows at most 8 rockets alive", function()
			expect(GunLogic.canSpawnRocket(r, 0)).toBe(true)
			expect(GunLogic.canSpawnRocket(r, 7)).toBe(true)
			expect(GunLogic.canSpawnRocket(r, 8)).toBe(false)
			expect(GunLogic.canSpawnRocket(r, 12)).toBe(false)
		end)

		it("a direct hit adds 160 on top of the splash", function()
			expect(rocket.damage).toBe(160)
			expect(GunLogic.hitDamage(rocket, 100, true)).toBe(160) -- no headshot
		end)
	end)
end
