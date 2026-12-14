--!strict
local Balance = require("../src/shared/Balance")
local CityLayout = require("../src/shared/Logic/CityLayout")

type Vec = { x: number, y: number, z: number }

local cfg = Balance.city

-- Road strips, computed here from cfg (not from the generator) so a generator bug
-- cannot hide itself. Each strip is an xz rectangle {x0, x1, z0, z1}.
local function roadStrips(): { { number } }
	local pitch = cfg.slab + cfg.road
	local half = (cfg.blocks * pitch + cfg.road) / 2
	local strips = {}
	for k = 0, cfg.blocks do
		local c = -half + cfg.road / 2 + k * pitch
		table.insert(strips, { c - cfg.road / 2, c + cfg.road / 2, -half, half }) -- N-S road
		table.insert(strips, { -half, half, c - cfg.road / 2, c + cfg.road / 2 }) -- E-W road
	end
	return strips
end

local function blockCentre(i: number): number
	local pitch = cfg.slab + cfg.road
	local half = (cfg.blocks * pitch + cfg.road) / 2
	return -half + cfg.road + cfg.slab / 2 + i * pitch
end

local function onRoad(p: Vec): boolean
	for _, s in roadStrips() do
		if p.x >= s[1] and p.x <= s[2] and p.z >= s[3] and p.z <= s[4] then
			return true
		end
	end
	return false
end

local function onSidewalk(p: Vec): boolean
	local halfSlab = cfg.slab / 2
	local halfLot = halfSlab - cfg.sidewalk
	for i = 0, cfg.blocks - 1 do
		for j = 0, cfg.blocks - 1 do
			local dx = math.abs(p.x - blockCentre(i))
			local dz = math.abs(p.z - blockCentre(j))
			if dx <= halfSlab and dz <= halfSlab and (dx >= halfLot or dz >= halfLot) then
				return true
			end
		end
	end
	return false
end

-- Axis-aligned half extents; an upright cylinder (rotated 90 degrees about Z)
-- swaps its X and Y extents.
local function halfExtents(p): Vec
	local sx, sy, sz = p.size.x, p.size.y, p.size.z
	if p.rot and math.abs(math.abs(p.rot.z) - 90) < 1e-6 then
		sx, sy = sy, sx
	end
	return { x = sx / 2, y = sy / 2, z = sz / 2 }
end

local function boxHitsStrip(p, s: { number }): boolean
	local h = halfExtents(p)
	local eps = 1e-6
	return p.pos.x + h.x > s[1] + eps
		and p.pos.x - h.x < s[2] - eps
		and p.pos.z + h.z > s[3] + eps
		and p.pos.z - h.z < s[4] - eps
end

local function serialise(city): string
	local out = {}
	for _, p in city.parts do
		table.insert(
			out,
			string.format(
				"%s %.3f %.3f %.3f %.3f %.3f %.3f %d %d %d %s",
				p.kind,
				p.pos.x,
				p.pos.y,
				p.pos.z,
				p.size.x,
				p.size.y,
				p.size.z,
				p.color.r,
				p.color.g,
				p.color.b,
				p.material
			)
		)
	end
	for _, d in city.drops do
		table.insert(out, string.format("drop %.3f %.3f", d.x, d.z))
	end
	return table.concat(out, "\n")
end

local function dist(a: Vec, b: Vec): number
	return math.sqrt((a.x - b.x) ^ 2 + (a.y - b.y) ^ 2 + (a.z - b.z) ^ 2)
end

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect
	local city = CityLayout.generate(7, cfg)

	describe("CityLayout.generate", function()
		it("the same seed gives the same output", function()
			local a = serialise(CityLayout.generate(7, cfg))
			local b = serialise(CityLayout.generate(7, cfg))
			expect(a == b).toBe(true)
		end)

		it("a different seed gives a different city", function()
			local a = serialise(CityLayout.generate(7, cfg))
			local b = serialise(CityLayout.generate(8, cfg))
			expect(a == b).toBe(false)
		end)

		it("stays under the 6,000 part budget (and the look notes' 4,500 city cap)", function()
			print(string.format("       City parts: %d", #city.parts))
			expect(#city.parts < 6000).toBe(true)
			expect(#city.parts < 4500).toBe(true)
		end)

		it("keeps building parts under the 2,400 hard cap", function()
			local n = 0
			for _, p in city.parts do
				if p.folder == "Buildings" then
					n += 1
				end
			end
			print(string.format("       Building parts: %d", n))
			expect(n > 500).toBe(true)
			expect(n <= 2400).toBe(true)
		end)

		it("stays inside the budgets for seeds 1 to 20 too", function()
			for seed = 1, 20 do
				local c = CityLayout.generate(seed, cfg)
				local b = 0
				for _, p in c.parts do
					if p.folder == "Buildings" then
						b += 1
					end
				end
				expect(#c.parts < 4500).toBe(true)
				expect(b <= 2400).toBe(true)
				expect(#c.drops >= 12).toBe(true)
			end
		end)

		it("no building intersects a road", function()
			local strips = roadStrips()
			local bad = 0
			local first = ""
			for _, p in city.parts do
				if p.folder == "Buildings" then
					for _, s in strips do
						if boxHitsStrip(p, s) then
							bad += 1
							if first == "" then
								first = string.format("%s at %.1f, %.1f", p.kind, p.pos.x, p.pos.z)
							end
							break
						end
					end
				end
			end
			if bad > 0 then
				error(string.format("%d building parts on a road, first: %s", bad, first))
			end
			expect(bad).toBe(0)
		end)

		it("every drop and car point lies on a road or sidewalk", function()
			for _, d in city.drops do
				expect(onRoad(d) or onSidewalk(d)).toBe(true)
			end
			for _, c in city.carPoints do
				expect(onRoad(c) or onSidewalk(c)).toBe(true)
			end
		end)

		it("spawns, depot and police station front are on a road or sidewalk", function()
			expect(#city.spawns >= 1).toBe(true)
			for _, s in city.spawns do
				expect(onRoad(s) or onSidewalk(s)).toBe(true)
			end
			expect(onRoad(city.depot) or onSidewalk(city.depot)).toBe(true)
			expect(onRoad(city.policeStation) or onSidewalk(city.policeStation)).toBe(true)
		end)

		it("has at least 12 drops, 4 car points and 40 sidewalk path points", function()
			expect(#city.drops >= 12).toBe(true)
			expect(#city.carPoints >= 4).toBe(true)
			local points = 0
			for _, path in city.sidewalkPaths do
				points += #path
				for _, p in path do
					expect(onSidewalk(p)).toBe(true)
				end
			end
			expect(points >= 40).toBe(true)
		end)

		it("puts the depot at least 150 studs from the centre", function()
			expect(dist(city.depot, city.centre) >= 150).toBe(true)
		end)

		it("only uses materials the look notes allow", function()
			local allowed = {
				Asphalt = true,
				Concrete = true,
				Brick = true,
				Plaster = true,
				Limestone = true,
				SmoothPlastic = true,
				Glass = true,
				Neon = true,
				Metal = true,
				Wood = true,
				WoodPlanks = true,
				Fabric = true,
				Grass = true,
				Slate = true,
			}
			for _, p in city.parts do
				expect(allowed[p.material] == true).toBe(true)
			end
		end)

		it("has 144 street lights, one light each", function()
			local lenses = 0
			for _, p in city.parts do
				if p.kind == "lampLens" then
					lenses += 1
					expect(p.light == true).toBe(true)
				end
			end
			expect(lenses).toBe(144)
		end)
	end)
end
