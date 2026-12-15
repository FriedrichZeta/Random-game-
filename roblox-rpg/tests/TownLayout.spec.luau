--!strict
-- Emberford, the town hub (docs/superpowers/specs/2026-12-15-rpg-town-hub.md).
local TownLayout = require("../src/shared/Logic/TownLayout")
local NpcRig = require("../src/shared/Logic/NpcRig")

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect
	local layout = TownLayout.generate()

	local function top(p): number
		if p.shape == "Cylinder" and p.rot.z == 90 then
			return p.pos.y + p.size.x / 2
		end
		local k = math.sqrt(0.5)
		if math.abs(p.rot.x) == 45 then
			return p.pos.y + (p.size.z / 2 + p.size.y / 2) * k
		elseif math.abs(p.rot.z) == 45 then
			return p.pos.y + (p.size.x / 2 + p.size.y / 2) * k
		end
		return p.pos.y + p.size.y / 2
	end
	-- horizontal half extents (good enough for the axis-aligned and upright parts checked here)
	local function halfXZ(p): (number, number)
		if p.shape == "Cylinder" and p.rot.z == 90 then
			return p.size.y / 2, p.size.z / 2
		end
		return p.size.x / 2, p.size.z / 2
	end
	local function overlapsRect(p, x1: number, x2: number, z1: number, z2: number): boolean
		local hx, hz = halfXZ(p)
		return p.pos.x + hx > x1 and p.pos.x - hx < x2 and p.pos.z + hz > z1 and p.pos.z - hz < z2
	end

	describe("TownLayout", function()
		it("stays inside the part budget, including the townsfolk", function()
			expect(#layout.parts <= 400).toBe(true)
			local npcParts = 0
			for _, n in TownLayout.NPCS do
				local c = #NpcRig.build(n.look) + 1 -- plus the HumanoidRootPart
				expect(c <= NpcRig.MAX_PARTS).toBe(true)
				npcParts += c
			end
			expect(#layout.parts + npcParts <= 640).toBe(true)
		end)

		it("keeps every part inside the town walls and the gate", function()
			for _, p in layout.parts do
				expect(p.pos.x >= -52 and p.pos.x <= 52).toBe(true)
				expect(p.pos.z >= 76 and p.pos.z <= 180).toBe(true)
			end
		end)

		it("fills Terrain on the 4-stud grid with its top at the floor", function()
			for _, f in TownLayout.TERRAIN do
				for _, pair in { { f.cx, f.sx }, { f.cz, f.sz } } do
					local lo = pair[1] - pair[2] / 2
					expect(lo % 4).toBe(0)
					expect(pair[2] % 4).toBe(0)
				end
				expect(f.cy + f.sy / 2).toBe(0)
			end
		end)

		it("leaves no step up to a roof or over a wall", function()
			local poles = {}
			for _, p in layout.parts do
				if p.name == "Pole" or p.name == "Trunk" then
					table.insert(poles, p)
					expect(top(p) >= 8).toBe(true) -- out of reach of a jump from the ground (7.2)
				end
			end
			for _, p in layout.parts do
				if p.collide and p.cat ~= "Walls" and p.cat ~= "Buildings" and p.name ~= "Pole" and p.name ~= "Trunk" then
					expect(top(p) <= TownLayout.PROP_TOP).toBe(true)
					if top(p) > 1.8 then
						for _, q in poles do
							local d = math.sqrt((p.pos.x - q.pos.x) ^ 2 + (p.pos.z - q.pos.z) ^ 2)
							expect(d >= 5).toBe(true)
						end
					end
				end
			end
			expect(TownLayout.PROP_TOP + 7.2 < TownLayout.EAVE).toBe(true)
			-- the highest roof point plus a jump stays under the town walls
			for _, p in layout.parts do
				if p.name == "Roof" or p.name == "Chimney" then
					expect(top(p) + 7.2 < TownLayout.WALL_HEIGHT).toBe(true)
				end
			end
		end)

		it("keeps the buildings apart, off the plaza and away from the walls", function()
			local fps = TownLayout.footprints()
			for i, a in fps do
				expect(a.x1 >= -48 + 6 and a.x2 <= 48 - 6).toBe(true)
				expect(a.z1 >= 80 + 8 and a.z2 <= 176 - 6).toBe(true)
				expect(a.x2 <= -20 or a.x1 >= 20 or a.z2 <= 104 or a.z1 >= 144).toBe(true)
				for j, b in fps do
					if i ~= j then
						expect(a.x2 + 4 <= b.x1 or b.x2 + 4 <= a.x1 or a.z2 + 4 <= b.z1 or b.z2 + 4 <= a.z1).toBe(true)
					end
				end
			end
		end)

		it("keeps the road from the gate to the plaza clear", function()
			for _, p in layout.parts do
				if p.collide and p.name ~= "Sill" and p.name ~= "SouthWall" then
					expect(overlapsRect(p, -6, 6, 76, 104)).toBe(false)
				end
			end
		end)

		it("puts four spawn pads on the plaza, clear of the fountain", function()
			local n = 0
			for _, p in layout.parts do
				if p.shape == "Spawn" then
					n += 1
					expect(math.abs(p.pos.x) <= 18 and p.pos.z >= 106 and p.pos.z <= 142).toBe(true)
					local d = math.sqrt(p.pos.x ^ 2 + (p.pos.z - 124) ^ 2)
					expect(d - 2 * math.sqrt(2) >= 6 + 2).toBe(true)
				end
			end
			expect(n).toBe(4)
		end)

		it("places the townsfolk in the open, with one shopkeeper of each kind by their wares", function()
			local kinds = {}
			for _, n in TownLayout.NPCS do
				expect(TownLayout.contains(n.x, n.z)).toBe(true)
				expect(#n.lines >= 1).toBe(true)
				expect(n.prompt == "Talk" or n.prompt == "Shop").toBe(true)
				expect((n.prompt == "Shop") == (n.shop ~= nil)).toBe(true)
				for _, f in TownLayout.footprints() do
					expect(n.x > f.x1 - 1 and n.x < f.x2 + 1 and n.z > f.z1 - 1 and n.z < f.z2 + 1).toBe(false)
				end
				if n.shop then
					expect(kinds[n.shop]).toBe(nil)
					kinds[n.shop] = n
				end
			end
			-- a player at Mira's counter front edge is well inside the trading range
			local mira = kinds.goods
			expect(mira.id).toBe("Mira")
			expect(math.sqrt((mira.x + 21) ^ 2 + (mira.z - 124) ^ 2) <= TownLayout.SHOP_RANGE - 8).toBe(true)
			-- Garrick stands in the forge yard, the anvil and the forge door within trading range
			local smith = kinds.weapons
			expect(smith.id).toBe("Garrick")
			expect(math.sqrt((smith.x - 20.5) ^ 2 + (smith.z - 96) ^ 2) <= TownLayout.SHOP_RANGE - 8).toBe(true)
			expect(math.sqrt((smith.x - 24.4) ^ 2 + (smith.z - 96) ^ 2) <= TownLayout.SHOP_RANGE - 6).toBe(true)
			expect(TownLayout.npc("Nobody")).toBe(nil)
		end)

		it("turns the north-east house into Garrick's Forge, with its yard outside the plaza and the road", function()
			local smithy = nil
			for _, b in TownLayout.BUILDINGS do
				if b.id == "Smithy" then
					smithy = b
				end
			end
			expect(smithy ~= nil).toBe(true)
			expect(smithy.sign[1]).toBe("GARRICK'S FORGE")
			local n = 0
			for _, p in layout.parts do
				if p.cat == "Forge" then
					n += 1
					expect(p.model).toBe("ForgeYard")
					expect(p.pos.x >= 18 and p.pos.x <= 24.4).toBe(true)
					expect(p.pos.z >= 86 and p.pos.z <= 108).toBe(true)
				end
			end
			expect(n >= 10 and n <= 20).toBe(true)
		end)

		it("knows where the town is", function()
			expect(TownLayout.contains(0, 124)).toBe(true)
			expect(TownLayout.contains(0, 78)).toBe(false)
			expect(TownLayout.contains(0, 60)).toBe(false)
			expect(TownLayout.contains(0, 78, 2)).toBe(true)
		end)

		it("gives eight lamp lights inside the town", function()
			local lights = TownLayout.lights()
			expect(#lights).toBe(8)
			for _, l in lights do
				expect(TownLayout.contains(l.x, l.z)).toBe(true)
				expect(l.lamp).toBe(true)
				expect(l.y).toBe(TownLayout.LAMP_Y)
			end
		end)

		it("is the same on every run", function()
			local again = TownLayout.generate()
			expect(#again.parts).toBe(#layout.parts)
			for i = 1, #layout.parts, 23 do
				expect(again.parts[i].color.r).toBe(layout.parts[i].color.r)
				expect(again.parts[i].pos.x).toBe(layout.parts[i].pos.x)
			end
		end)
	end)
end
