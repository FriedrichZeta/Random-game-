--!strict
-- The land around the yard and Thornwood (docs/superpowers/specs/2026-12-15-rpg-world-and-content.md, "World").
local WorldLayout = require("../src/shared/Logic/WorldLayout")
local ArenaLayout = require("../src/shared/Logic/ArenaLayout")
local TownLayout = require("../src/shared/Logic/TownLayout")

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect
	local W = WorldLayout
	local world = W.generate(W.SEED)

	local MATERIALS = {
		Grass = true, LeafyGrass = true, Ground = true, Mud = true, Rock = true, Snow = true, Sand = true,
		Cobblestone = true, Pavement = true,
	}

	local function dist(x: number, z: number, c): number
		return math.sqrt((x - c.x) ^ 2 + (z - c.z) ^ 2)
	end

	describe("WorldLayout ground", function()
		it("is flat at the yard's walls and under the town, and sits below the yard's floor inside it", function()
			for _, p in { { 0, -84 }, { 84, 0 }, { -84, 40 }, { 60, 84 }, { 0, 130 }, { -40, 170 }, { 40, 100 } } do
				expect(W.height(p[1], p[2])).toBeNear(0, 0.3)
			end
			expect(W.height(0, 0) <= -6).toBe(true)
			expect(W.height(70, -70) <= -6).toBe(true)
		end)

		it("keeps the road gentle enough to walk and run on", function()
			local R = W.ROAD
			for i = 1, #R - 1 do
				for k = 0, 20 do
					local s = k / 20
					local x, z = R[i][1] + (R[i + 1][1] - R[i][1]) * s, R[i][2] + (R[i + 1][2] - R[i][2]) * s
					if z < -84 then
						expect(W.slope(x, z) < 0.45).toBe(true)
					end
				end
			end
		end)

		it("flattens the camps and the fort", function()
			local all = table.clone(W.CAMPS)
			table.insert(all, W.FORT)
			for _, c in all do
				local h0 = W.height(c.x, c.z)
				for a = 0, 330, 30 do
					local r = c.r - 3
					local h = W.height(c.x + math.cos(math.rad(a)) * r, c.z + math.sin(math.rad(a)) * r)
					expect(math.abs(h - h0) < 0.5).toBe(true)
				end
			end
		end)

		it("puts the camps and the fort inside Thornwood, off the lake, next to the road", function()
			local all = table.clone(W.CAMPS)
			table.insert(all, W.FORT)
			for _, c in all do
				expect(W.inRect(c.x, c.z, W.ZONE)).toBe(true)
				expect(dist(c.x, c.z, W.LAKE) > W.LAKE.r + c.r).toBe(true)
				local d = W.roadDist(c.x, c.z)
				expect(d < 140).toBe(true)
			end
		end)

		it("holds water in the lake below the shore", function()
			expect(W.height(W.LAKE.x, W.LAKE.z) < W.WATER_Y - 4).toBe(true)
			expect(W.height(W.LAKE.x + W.LAKE.r + 30, W.LAKE.z) > W.WATER_Y).toBe(true)
		end)

		it("rises into mountains at the world's edge", function()
			local B = W.BOUNDS
			for _, p in { { B.x1 + 12, 0 }, { B.x2 - 12, -300 }, { 0, B.z1 + 12 }, { 100, B.z2 - 12 } } do
				expect(W.height(p[1], p[2]) > 60).toBe(true)
			end
		end)

		it("names a known Terrain material everywhere, with mud on the road and paving in the fort", function()
			for x = W.BOUNDS.x1, W.BOUNDS.x2, 40 do
				for z = W.BOUNDS.z1, W.BOUNDS.z2, 40 do
					expect(MATERIALS[W.surface(x, z)]).toBe(true)
				end
			end
			expect(W.surface(0, -125)).toBe("Mud")
			expect(W.surface(W.FORT.x, W.FORT.z)).toBe("Pavement")
			expect(W.surface(W.LAKE.x + W.LAKE.r - 6, W.LAKE.z)).toBe("Sand")
		end)
	end)

	describe("WorldLayout parts", function()
		it("is the same every time for the same seed", function()
			local again = W.generate(W.SEED)
			expect(#again.parts).toBe(#world.parts)
			for i = 1, #world.parts, 37 do
				expect(again.parts[i].pos.x).toBe(world.parts[i].pos.x)
				expect(again.parts[i].pos.z).toBe(world.parts[i].pos.z)
			end
		end)

		it("stays inside the phone budget, with the yard and town under 2,000 parts", function()
			expect(W.MAX_PARTS).toBe(1250)
			expect(#world.parts <= W.MAX_PARTS).toBe(true)
			local arena = #ArenaLayout.generate(ArenaLayout.SEED).parts
			local town = #TownLayout.generate(TownLayout.SEED).parts
			expect(arena + town + #world.parts < 2000).toBe(true)
		end)

		it("has a real forest: plenty of trees, bushes and rocks", function()
			local trunks, bushes = 0, 0
			for _, p in world.parts do
				if p.name == "Trunk" then
					trunks += 1
				elseif p.name == "Bush" then
					bushes += 1
				end
			end
			expect(trunks >= 150).toBe(true)
			expect(bushes >= 60).toBe(true)
			expect(#world.rocks >= 80).toBe(true)
		end)

		it("keeps trees, bushes and rocks off the road, the camps, the fort, the lake and the walls", function()
			local flats = table.clone(W.CAMPS)
			table.insert(flats, W.FORT)
			local function check(x: number, z: number)
				expect(W.roadDist(x, z) > W.ROAD_WIDTH * 0.7).toBe(true)
				for _, c in flats do
					expect(dist(x, z, c) > c.r).toBe(true)
				end
				expect(dist(x, z, W.LAKE) > W.LAKE.r + 4).toBe(true)
				expect(W.inRect(x, z, W.ARENA, 8)).toBe(false)
				expect(W.inRect(x, z, W.TOWN, 8)).toBe(false)
			end
			for _, p in world.parts do
				if p.cat == "Trees" or p.cat == "Bushes" then
					check(p.pos.x, p.pos.z)
				end
			end
			for _, r in world.rocks do
				check(r.x, r.z)
			end
		end)

		it("keeps every part inside the world and every value in range", function()
			local B = W.BOUNDS
			for _, p in world.parts do
				expect(W.inRect(p.pos.x, p.pos.z, B)).toBe(true)
				expect(p.size.x > 0 and p.size.y > 0 and p.size.z > 0).toBe(true)
				for _, c in { p.color.r, p.color.g, p.color.b } do
					expect(c).toBeBetween(0, 255)
				end
			end
		end)

		it("closes the world with four invisible walls", function()
			local edges = 0
			for _, p in world.parts do
				if p.name == "Edge" then
					edges += 1
					expect(p.collide).toBe(true)
					expect(p.transparency).toBe(1)
				end
			end
			expect(edges).toBe(4)
		end)

		it("keeps every model under 40 parts", function()
			local per: { [string]: number } = {}
			for _, p in world.parts do
				if p.model then
					per[p.model] = (per[p.model] or 0) + 1
				end
			end
			for _, n in per do
				expect(n <= 40).toBe(true)
			end
		end)

		it("lights the road, the camp fires and the fort's braziers", function()
			local lamps, flames = 0, 0
			for _, l in world.lights do
				if l.lamp then
					lamps += 1
				elseif l.flame then
					flames += 1
				end
			end
			expect(lamps >= 5).toBe(true)
			expect(flames).toBe(#W.CAMPS + 4)
		end)
	end)
end
