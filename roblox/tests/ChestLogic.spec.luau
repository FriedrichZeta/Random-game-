-- Tests for the mystery chest (src/shared/Logic/ChestLogic.luau): odds, spin timing,
-- and the prop's placement in the generated arena.

local ChestLogic = require("../src/shared/Logic/ChestLogic")
local RuinsLayout = require("../src/shared/Logic/RuinsLayout")
local Climb = require("./helpers/Climb")

-- Park-Miller, seeded: a deterministic rng returning [0, 1)
local function seeded(seed)
	local s = seed
	return function()
		s = (s * 48271) % 2147483647
		return (s - 1) / 2147483646
	end
end

local function matrix(rot)
	local a, b, c = math.rad(rot.x), math.rad(rot.y), math.rad(rot.z)
	local ca, sa, cb, sb, cc, sc = math.cos(a), math.sin(a), math.cos(b), math.sin(b), math.cos(c), math.sin(c)
	return {
		cb * cc, -cb * sc, sb,
		ca * sc + sa * sb * cc, ca * cc - sa * sb * sc, -sa * cb,
		sa * sc - ca * sb * cc, sa * cc + ca * sb * sc, ca * cb,
	}
end

local function bounds(p)
	local m = matrix(p.rot)
	local hx, hy, hz = p.size.x / 2, p.size.y / 2, p.size.z / 2
	local ex = math.abs(m[1]) * hx + math.abs(m[2]) * hy + math.abs(m[3]) * hz
	local ey = math.abs(m[4]) * hx + math.abs(m[5]) * hy + math.abs(m[6]) * hz
	local ez = math.abs(m[7]) * hx + math.abs(m[8]) * hy + math.abs(m[9]) * hz
	return { x1 = p.pos.x - ex, x2 = p.pos.x + ex, y1 = p.pos.y - ey, y2 = p.pos.y + ey, z1 = p.pos.z - ez, z2 = p.pos.z + ez }
end

-- The 8 world corners of a part, and its local axes projected onto the ground plane.
local function corners(p)
	local m = matrix(p.rot)
	local out = {}
	for _, sx in { -1, 1 } do
		for _, sy in { -1, 1 } do
			for _, sz in { -1, 1 } do
				local lx, ly, lz = sx * p.size.x / 2, sy * p.size.y / 2, sz * p.size.z / 2
				table.insert(out, {
					p.pos.x + m[1] * lx + m[2] * ly + m[3] * lz,
					p.pos.z + m[7] * lx + m[8] * ly + m[9] * lz,
				})
			end
		end
	end
	local axes = {}
	for k = 1, 3 do
		local ax, az = m[k], m[6 + k]
		local L = math.sqrt(ax * ax + az * az)
		if L > 1e-3 then
			table.insert(axes, { ax / L, az / L })
		end
	end
	return out, axes
end

-- Do two parts' ground footprints come within gap of each other? (2D separating axes)
local function footprintsTouch(a, b, gap)
	local ca, axa = corners(a)
	local cb, axb = corners(b)
	for _, axes in { axa, axb } do
		for _, ax in axes do
			local a1, a2, b1, b2 = math.huge, -math.huge, math.huge, -math.huge
			for _, c in ca do
				local d = c[1] * ax[1] + c[2] * ax[2]
				a1, a2 = math.min(a1, d), math.max(a2, d)
			end
			for _, c in cb do
				local d = c[1] * ax[1] + c[2] * ax[2]
				b1, b2 = math.min(b1, d), math.max(b2, d)
			end
			if a2 + gap <= b1 or b2 + gap <= a1 then
				return false
			end
		end
	end
	return true
end

local function rectDist(b, x, z)
	local dx = math.max(0, b.x1 - x, x - b.x2)
	local dz = math.max(0, b.z1 - z, z - b.z2)
	return math.sqrt(dx * dx + dz * dz)
end

local SEEDS = { 7, 1, 2, 3, 42, 99, 1234 }

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	describe("ChestLogic odds", function()
		it("has the placeholder weapon list", function()
			local total = 0
			for _, w in ChestLogic.WEAPONS do
				total += w.weight
			end
			expect(#ChestLogic.WEAPONS).toBe(8)
			expect(total).toBe(100)
		end)

		it("respects the weights over many rolls", function()
			local rng = seeded(12345)
			local counts, n, last = {}, 200000, nil
			for _ = 1, n do
				last = ChestLogic.pick(rng, ChestLogic.WEAPONS, nil)
				counts[last] = (counts[last] or 0) + 1
			end
			for _, w in ChestLogic.WEAPONS do
				expect((counts[w.name] or 0) / n).toBeNear(w.weight / 100, 0.006)
			end
		end)

		it("never gives the same weapon twice in a row", function()
			local rng = seeded(777)
			local last = nil
			local counts, n = {}, 100000
			for _ = 1, n do
				local name = ChestLogic.pick(rng, ChestLogic.WEAPONS, last)
				expect(name ~= last).toBe(true)
				counts[name] = (counts[name] or 0) + 1
				last = name
			end
			-- still weighted: the rarest is still rarest, the commonest commonest
			expect(counts["Pistol"] > counts["Shotgun"]).toBe(true)
			expect(counts["Rocket Launcher"] < counts["Plasma Gun"]).toBe(true)
		end)

		it("handles an empty list and a list of one", function()
			expect(ChestLogic.pick(seeded(1), {}, nil)).toBe(nil)
			local one = { { name = "Pistol", weight = 1 } }
			expect(ChestLogic.pick(seeded(1), one, nil)).toBe("Pistol")
			-- with one name the no-repeat rule can't hold; it still answers
			expect(ChestLogic.pick(seeded(1), one, "Pistol")).toBe("Pistol")
			-- zero weights fall back to an even pick
			local zero = { { name = "A", weight = 0 }, { name = "B", weight = 0 } }
			expect(ChestLogic.pick(seeded(3), zero, "A")).toBe("B")
		end)
	end)

	describe("ChestLogic spin", function()
		it("makes delays that grow and sum to the total", function()
			for _, case in { { 3.5, 24 }, { 3.5, 2 }, { 1, 10 }, { 10, 50 } } do
				local d = ChestLogic.spinSchedule(case[1], case[2])
				expect(#d).toBe(case[2])
				local sum = 0
				for i, v in d do
					sum += v
					expect(v > 0).toBe(true)
					if i > 1 then
						expect(v > d[i - 1]).toBe(true)
					end
				end
				expect(sum).toBeNear(case[1], 1e-9)
			end
		end)

		it("handles one step and no steps", function()
			local one = ChestLogic.spinSchedule(3.5, 1)
			expect(#one).toBe(1)
			expect(one[1]).toBeNear(3.5, 1e-9)
			expect(#ChestLogic.spinSchedule(3.5, 0)).toBe(0)
		end)

		it("starts fast enough to read as spinning and ends slow", function()
			local d = ChestLogic.spinSchedule(ChestLogic.SPIN_TIME, ChestLogic.SPIN_STEPS)
			expect(d[1] < 0.1).toBe(true)
			expect(d[#d] > 0.25).toBe(true)
		end)

		it("shows names that change every step and land on the winner", function()
			local rng = seeded(99)
			for _ = 1, 200 do
				local winner = ChestLogic.pick(rng, ChestLogic.WEAPONS, nil)
				local names = ChestLogic.spinNames(rng, ChestLogic.WEAPONS, winner, ChestLogic.SPIN_STEPS)
				expect(#names).toBe(ChestLogic.SPIN_STEPS)
				expect(names[#names]).toBe(winner)
				for i = 2, #names do
					expect(names[i] ~= names[i - 1]).toBe(true)
				end
			end
		end)
	end)

	describe("ChestLogic prop", function()
		local cfg = RuinsLayout.defaultConfig()
		local closed = ChestLogic.parts(ChestLogic.PLACE, 0)
		local open = ChestLogic.parts(ChestLogic.PLACE, ChestLogic.LID_OPEN)

		it("is a 5 x 3 x 3 chest with a lid and a light", function()
			local all, lid = { x1 = math.huge, x2 = -math.huge, y1 = math.huge, y2 = -math.huge, z1 = math.huge, z2 = -math.huge }, 0
			local flat = ChestLogic.parts({ x = 0, y = 0, z = 0, yaw = 0 }, 0)
			for _, p in flat.parts do
				local b = bounds(p)
				all.x1, all.x2 = math.min(all.x1, b.x1), math.max(all.x2, b.x2)
				all.y1, all.y2 = math.min(all.y1, b.y1), math.max(all.y2, b.y2)
				all.z1, all.z2 = math.min(all.z1, b.z1), math.max(all.z2, b.z2)
				if p.lid then
					lid += 1
				end
				expect(math.min(p.size.x, p.size.y, p.size.z) >= 0.1).toBe(true)
			end
			expect(all.x2 - all.x1).toBeBetween(4.8, 5.4)
			expect(all.y2 - all.y1).toBeBetween(2.8, 3.3)
			expect(all.z2 - all.z1).toBeBetween(2.8, 3.4)
			expect(lid >= 3).toBe(true)
			expect(flat.parts[flat.lightPart] ~= nil).toBe(true)
			expect(flat.parts[flat.promptPart] ~= nil).toBe(true)
		end)

		it("fits the part budget and the light budget", function()
			for _, seed in SEEDS do
				local lay = RuinsLayout.generate(seed, RuinsLayout.defaultConfig())
				expect(#closed.parts).toBeBetween(10, 40)
				expect(#lay.parts + 7 + #closed.parts).toBeBetween(0, cfg.budget.total)
				expect(#lay.lights + 1).toBeBetween(0, 12)
			end
		end)

		it("stands on the plaza, clear of the paths, zones and the base barrel", function()
			for _, seed in SEEDS do
				local lay = RuinsLayout.generate(seed, RuinsLayout.defaultConfig())
				for _, state in { closed, open } do
					for _, p in state.parts do
						local b = bounds(p)
						-- on the 40 x 40 plaza
						expect(b.x1 > -20 and b.x2 < 20 and b.z1 > -20 and b.z2 < 20).toBe(true)
						expect(b.y1 >= 0.19).toBe(true)
						-- the avenue corridors (look notes §1)
						expect(b.x1 > 5.3 or b.x2 < -5.3).toBe(true)
						expect(b.z1 > 5.3 or b.z2 < -5.3).toBe(true)
						-- clearance zones: r 9 round the SpawnLocation, r 8 round zombie spawns
						expect(rectDist(b, lay.markers.spawn.x, lay.markers.spawn.z) > 9).toBe(true)
						for _, z in lay.markers.zombie do
							expect(rectDist(b, z.x, z.z) > 8).toBe(true)
						end
						-- the 8-stud walk paths
						for _, line in lay.walk do
							for i = 2, #line do
								local a, c = line[i - 1], line[i]
								local L = math.sqrt((c.x - a.x) ^ 2 + (c.z - a.z) ^ 2)
								for s = 0, L, 0.5 do
									local f = s / L
									expect(rectDist(b, a.x + (c.x - a.x) * f, a.z + (c.z - a.z) * f) >= 4).toBe(true)
								end
							end
						end
					end
				end
				-- far from the base barrel and its fire (look notes §6), so neither hides the other
				local bx, bz = ChestLogic.PLACE.x, ChestLogic.PLACE.z
				for _, l in lay.lights do
					if l.name == "FireLightBase" then
						expect(math.sqrt((l.pos.x - bx) ^ 2 + (l.pos.z - bz) ^ 2) > 15).toBe(true)
					end
				end
			end
		end)

		it("doesn't overlap anything collidable in the arena", function()
			for _, seed in SEEDS do
				local lay = RuinsLayout.generate(seed, RuinsLayout.defaultConfig())
				for _, state in { closed, open } do
					for _, p in state.parts do
						local b = bounds(p)
						for _, q in lay.parts do
							if q.collide and (q.transparency or 0) < 1 then
								local c = bounds(q)
								local hit = b.y1 < c.y2 - 0.01 and c.y1 < b.y2 - 0.01
									and b.x1 < c.x2 + 0.2 and c.x1 < b.x2 + 0.2 and b.z1 < c.z2 + 0.2 and c.z1 < b.z2 + 0.2
									and footprintsTouch(p, q, 0.2)
								if hit then
									error(string.format("seed %d: chest part at (%.1f, %.1f) hits %s %s", seed, p.pos.x, p.pos.z, tostring(q.model), q.material))
								end
							end
						end
					end
				end
			end
		end)

		it("can't be used to climb anywhere new, lid shut or open", function()
			for _, seed in SEEDS do
				local lay = RuinsLayout.generate(seed, RuinsLayout.defaultConfig())
				local nodes, before = Climb.solve(lay)
				local count = 0
				for i in nodes do
					if before[i] then
						count += 1
					end
				end
				for _, state in { closed, open } do
					local merged = table.clone(lay)
					merged.parts = table.clone(lay.parts)
					for _, p in state.parts do
						table.insert(merged.parts, p)
					end
					local n2, after = Climb.solve(merged)
					local count2, chestReached = 0, 0
					for i, n in n2 do
						if after[i] then
							if n.part.chest then
								chestReached += 1
							else
								count2 += 1
							end
						end
					end
					-- the same arena parts are reachable as without the chest
					expect(count2).toBe(count)
					expect(#Climb.violations(merged)).toBe(0)
				end
			end
		end)
	end)
end
