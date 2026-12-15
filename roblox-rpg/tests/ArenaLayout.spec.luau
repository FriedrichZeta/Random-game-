--!strict
-- The Training Yard layout (look notes 1.1 to 1.10).
local ArenaLayout = require("../src/shared/Logic/ArenaLayout")

local function hypot(a: number, b: number): number
	return math.sqrt(a * a + b * b)
end

local CAPS = {
	Floor = 800, Walls = 420, Towers = 48, Gates = 80, Pits = 160, Pillars = 64, Torches = 80, Banners = 48,
	Barrels = 56, Crates = 60, Dummy = 15, Racks = 20, Sign = 6, Kerb = 8, Pads = 4, Rubble = 40, Tufts = 80,
}

local function inRect(x: number, z: number, r, pad: number): boolean
	return x >= r.x1 - pad and x <= r.x2 + pad and z >= r.z1 - pad and z <= r.z2 + pad
end

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect
	local f = ArenaLayout.features()
	local layout = ArenaLayout.generate(ArenaLayout.SEED)

	describe("ArenaLayout clearances (1.2)", function()
		local c = ArenaLayout.clearances(f)
		it("keeps every gap at or above its limit, with the table's smallest values", function()
			expect(c.pitProp).toBeBetween(8, 8.3)
			expect(c.pitWall).toBeNear(8.0, 1e-6)
			expect(c.pitPit).toBeNear(16.5, 0.05)
			expect(c.pitSafe).toBeNear(41.2, 0.05)
			expect(c.pitPad).toBeNear(54.6, 0.05)
			expect(c.padProp).toBeNear(7.2, 0.06)
			expect(c.propProp).toBeNear(10.9, 0.05)
			expect(c.propRoad).toBeNear(2.7, 0.05)
		end)

		it("has 7 pits on tile centres and 4 pads in the safe zone", function()
			expect(#f.pits).toBe(7)
			for _, p in f.pits do
				expect(p.x % 8).toBe(0)
				expect(p.z % 8).toBe(0)
			end
			expect(#f.pads).toBe(4)
			for _, p in f.pads do
				expect(inRect(p.x, p.z, f.safeZone, 0)).toBe(true)
			end
		end)
	end)

	describe("ArenaLayout south gate (town hub)", function()
		it("leaves the south gate open: nothing solid in the 12 x 12 opening", function()
			for _, p in layout.parts do
				if p.collide then
					local hx, hy, hz = p.size.x / 2, p.size.y / 2, p.size.z / 2
					local blocks = p.pos.x + hx > -6 and p.pos.x - hx < 6
						and p.pos.z + hz > 74 and p.pos.z - hz < 80
						and p.pos.y + hy > 0.05 and p.pos.y - hy < 12
					if blocks then
						print("blocks the south gate:", p.cat, p.name, p.pos.x, p.pos.y, p.pos.z)
					end
					expect(blocks).toBe(false)
				end
			end
		end)

		it("leaves the north gate open to Thornwood: nothing solid in the 12 x 12 opening", function()
			for _, p in layout.parts do
				if p.collide then
					local hx, hy, hz = p.size.x / 2, p.size.y / 2, p.size.z / 2
					local blocks = p.pos.x + hx > -6 and p.pos.x - hx < 6
						and p.pos.z + hz > -80 and p.pos.z - hz < -74
						and p.pos.y + hy > 0.05 and p.pos.y - hy < 12
					if blocks then
						print("blocks the north gate:", p.cat, p.name, p.pos.x, p.pos.y, p.pos.z)
					end
					expect(blocks).toBe(false)
				end
			end
		end)

		it("keeps the east and west gates shut and leaves spawning to the town", function()
			local backings, spawns = 0, 0
			for _, p in layout.parts do
				if p.name == "DoorBacking" then
					backings += 1
				end
				if p.shape == "Spawn" then
					spawns += 1
				end
			end
			expect(backings).toBe(2)
			expect(spawns).toBe(0)
		end)
	end)

	describe("ArenaLayout parts (1.10)", function()
		it("stays under every category cap and the 1,989 total", function()
			local counts = {}
			for _, p in layout.parts do
				counts[p.cat] = (counts[p.cat] or 0) + 1
			end
			local total = 0
			for cat, n in counts do
				local cap = CAPS[cat]
				if cap == nil then
					error("unknown category " .. cat)
				end
				if n > cap then
					error(string.format("%s has %d parts, cap %d", cat, n, cap))
				end
				total += n
			end
			expect(total).toBe(#layout.parts)
			expect(total).toBeBetween(1500, 1989)
		end)

		it("lays 361 floor tiles: 37 road places (3 hold road-end pits), 12 flagstone, 7 pit", function()
			local kinds = {}
			for _, p in layout.parts do
				if p.cat == "Floor" and p.kind then
					kinds[p.kind] = (kinds[p.kind] or 0) + 1
				end
			end
			expect((kinds.Tile or 0) + (kinds.Road or 0) + (kinds.Flag or 0) + (kinds.PitTile or 0)).toBe(361)
			expect(kinds.Road).toBe(34) -- pits (0,-64), (64,0), (-64,0) sit at the road ends
			expect(kinds.Flag).toBe(12)
			expect(kinds.PitTile).toBe(7)
			expect(kinds.Stone).toBe(240)
		end)

		it("is the same every time for one seed", function()
			local again = ArenaLayout.generate(ArenaLayout.SEED)
			expect(#again.parts).toBe(#layout.parts)
			for i = 1, #layout.parts, 37 do
				local a, b = layout.parts[i], again.parts[i]
				expect(a.pos.x).toBe(b.pos.x)
				expect(a.color.r).toBe(b.color.r)
			end
		end)

		it("keeps loose stones out of the safe zone, the pits and the road centre lines", function()
			for _, p in layout.parts do
				if p.kind == "Stone" then
					expect(inRect(p.pos.x, p.pos.z, f.safeZone, 1)).toBe(false)
					expect(math.min(math.abs(p.pos.x), math.abs(p.pos.z)) >= 2).toBe(true)
					for _, pit in f.pits do
						expect(hypot(p.pos.x - pit.x, p.pos.z - pit.z) >= 5.5).toBe(true)
					end
				end
			end
		end)

		it("makes all wall decoration non-collidable and the walls unclimbable", function()
			local caps = 0
			for _, p in layout.parts do
				if p.cat == "Torches" or p.cat == "Banners" or p.cat == "Tufts" then
					expect(p.collide).toBe(false)
				end
				if p.cat == "Gates" and p.name ~= "DoorBacking" then
					expect(p.collide).toBe(false)
				end
				if p.name == "WallCap" then
					caps += 1
					expect(p.transparency).toBe(1)
					expect(p.collide).toBe(true)
					expect(p.pos.y - p.size.y / 2).toBe(16)
				end
				if p.collide and p.cat ~= "Walls" and p.cat ~= "Towers" and p.cat ~= "Gates" and p.cat ~= "Floor" then
					-- nothing standable near a wall is higher than a crate stack (6): 6 + 7.2 jump < 16
					local top = p.pos.y + p.size.y / 2
					if math.max(math.abs(p.pos.x), math.abs(p.pos.z)) > 60 then
						expect(top <= 6.5).toBe(true)
					end
				end
			end
			expect(caps).toBe(4)
		end)

		it("turns shadows off on every part under 1 stud", function()
			for _, p in layout.parts do
				if math.min(p.size.x, p.size.y, p.size.z) < 1 then
					expect(p.shadow).toBe(false)
				end
			end
		end)

		it("uses only real materials and valid colours", function()
			local ok = {
				Slate = true, Cobblestone = true, Pavement = true, Basalt = true, Granite = true, Grass = true,
				Glass = true, Metal = true, WoodPlanks = true, Wood = true, Fabric = true, Neon = true,
			}
			for _, p in layout.parts do
				expect(ok[p.material] == true).toBe(true)
				for _, ch in { p.color.r, p.color.g, p.color.b } do
					expect(ch).toBeBetween(0, 255)
					expect(ch % 1).toBe(0)
				end
				expect(math.min(p.size.x, p.size.y, p.size.z) > 0).toBe(true)
			end
		end)

		it("gives every pit a spawn point 1 stud above its ember disc", function()
			for _, pit in f.pits do
				local m = layout.models[pit.name]
				expect(m ~= nil).toBe(true)
				expect(m.primary).toBe("Ember")
				expect(m.attrs.SpawnPoint.x).toBe(pit.x)
				expect(m.attrs.SpawnPoint.z).toBe(pit.z)
				expect(m.attrs.SpawnPoint.y).toBeNear(1.06, 1e-6)
			end
		end)

		it("lists 16 torch lights inside the courtyard", function()
			expect(#f.torches).toBe(16)
			for _, l in f.torches do
				expect(math.max(math.abs(l.x), math.abs(l.z))).toBeBetween(70, 74)
				expect(l.y).toBeNear(9.8, 1e-6)
			end
		end)
	end)
end
