-- Tests for the dummy placement (src/shared/Logic/DummyPlan.luau) against the generated map.

local DummyPlan = require("../src/shared/Logic/DummyPlan")
local RuinsLayout = require("../src/shared/Logic/RuinsLayout")
local ChestLogic = require("../src/shared/Logic/ChestLogic")

local STEP = 0.75 -- ground layers are walked over; a part counts once it rises above this
local HEAD = 9
local SEEDS = { 7, 1, 2, 3, 4, 5, 6 }

local function matrix(rot)
	local a, b, c = math.rad(rot.x), math.rad(rot.y), math.rad(rot.z)
	local ca, sa, cb, sb, cc, sc = math.cos(a), math.sin(a), math.cos(b), math.sin(b), math.cos(c), math.sin(c)
	return {
		cb * cc, -cb * sc, sb,
		ca * sc + sa * sb * cc, ca * cc - sa * sb * sc, -sa * cb,
		sa * sc - ca * sb * cc, sa * cc + ca * sb * sc, ca * cb,
	}
end

-- conservative world bounds of a rotated box
local function bounds(p)
	local m = matrix(p.rot)
	local hx, hy, hz = p.size.x / 2, p.size.y / 2, p.size.z / 2
	local ex = math.abs(m[1]) * hx + math.abs(m[2]) * hy + math.abs(m[3]) * hz
	local ey = math.abs(m[4]) * hx + math.abs(m[5]) * hy + math.abs(m[6]) * hz
	local ez = math.abs(m[7]) * hx + math.abs(m[8]) * hy + math.abs(m[9]) * hz
	return { x1 = p.pos.x - ex, x2 = p.pos.x + ex, y1 = p.pos.y - ey, y2 = p.pos.y + ey, z1 = p.pos.z - ez, z2 = p.pos.z + ez }
end

local function distToBounds(b, x, z)
	local dx = math.max(0, b.x1 - x, x - b.x2)
	local dz = math.max(0, b.z1 - z, z - b.z2)
	return math.sqrt(dx * dx + dz * dz)
end

local function distToSegment(px, pz, ax, az, bx, bz)
	local dx, dz = bx - ax, bz - az
	local len2 = dx * dx + dz * dz
	local t = if len2 == 0 then 0 else math.clamp(((px - ax) * dx + (pz - az) * dz) / len2, 0, 1)
	local qx, qz = ax + dx * t, az + dz * t
	return math.sqrt((px - qx) ^ 2 + (pz - qz) ^ 2)
end

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect
	local cfg = RuinsLayout.defaultConfig()

	describe("DummyPlan", function()
		it("has 4 uniquely named dummies with the notes' health and respawn", function()
			expect(#DummyPlan.list).toBe(4)
			local seen = {}
			for _, d in DummyPlan.list do
				expect(seen[d.name]).toBe(nil)
				seen[d.name] = true
			end
			expect(DummyPlan.HEALTH).toBe(150)
			expect(DummyPlan.RESPAWN).toBe(5)
		end)

		it("keeps dummies apart from each other", function()
			for i = 1, #DummyPlan.list do
				for j = i + 1, #DummyPlan.list do
					local a, b = DummyPlan.list[i], DummyPlan.list[j]
					expect(math.sqrt((a.x - b.x) ^ 2 + (a.z - b.z) ^ 2) >= 4).toBe(true)
				end
			end
		end)

		for _, seed in SEEDS do
			local layout = RuinsLayout.generate(seed, cfg)

			it(string.format("seed %d: stays out of the spawn (r 9) and zombie (r 8) clearance zones", seed), function()
				local sp = layout.markers.spawn
				for _, d in DummyPlan.list do
					expect(math.sqrt((d.x - sp.x) ^ 2 + (d.z - sp.z) ^ 2) > cfg.markers.spawnRadius + 1).toBe(true)
					for _, z in layout.markers.zombie do
						expect(math.sqrt((d.x - z.x) ^ 2 + (d.z - z.z) ^ 2) > cfg.markers.zombieRadius + 1).toBe(true)
					end
				end
			end)

			it(string.format("seed %d: at least %d studs from every wall and prop", seed, DummyPlan.WALL_CLEAR), function()
				for _, d in DummyPlan.list do
					for _, p in layout.parts do
						if p.collide then
							local b = bounds(p)
							if b.y2 > STEP and b.y1 < HEAD then
								local dist = distToBounds(b, d.x, d.z)
								if dist < DummyPlan.WALL_CLEAR then
									error(string.format("%s is %.2f from a %s part at (%.1f, %.1f)", d.name, dist, p.kind or "?", p.pos.x, p.pos.z))
								end
							end
						end
					end
				end
			end)

			it(string.format("seed %d: away from the walk lines and the chest", seed), function()
				for _, d in DummyPlan.list do
					for _, line in layout.walk do
						for i = 1, #line - 1 do
							local dist = distToSegment(d.x, d.z, line[i].x, line[i].z, line[i + 1].x, line[i + 1].z)
							expect(dist >= DummyPlan.WALK_CLEAR).toBe(true)
						end
					end
					local c = ChestLogic.PLACE
					expect(math.sqrt((d.x - c.x) ^ 2 + (d.z - c.z) ^ 2) >= DummyPlan.CHEST_CLEAR).toBe(true)
				end
			end)
		end

		it("stands near the base plaza (within 45 studs of the centre) and inside the arena", function()
			for _, d in DummyPlan.list do
				expect(math.sqrt(d.x ^ 2 + d.z ^ 2) <= 45).toBe(true)
				expect(math.abs(d.x) < cfg.half and math.abs(d.z) < cfg.half).toBe(true)
			end
		end)
	end)
end
