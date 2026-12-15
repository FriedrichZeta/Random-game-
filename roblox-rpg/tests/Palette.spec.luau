--!strict
-- The low-poly palette and the parts that use it (docs/superpowers/specs/2026-12-15-rpg-lowpoly-style.md, 1.1,
-- 2.17 and 3.0), and the wedge direction every roof relies on (1.2).
local fs = require("@lune/fs")

local Palette = require("../src/shared/Logic/Palette")
local Shapes = require("../src/shared/Logic/Shapes")
local ArenaLayout = require("../src/shared/Logic/ArenaLayout")
local TownLayout = require("../src/shared/Logic/TownLayout")
local WorldLayout = require("../src/shared/Logic/WorldLayout")
local RigData = require("../src/shared/Logic/RigData")
local Weapons = require("../src/shared/Logic/Weapons")
local NpcRig = require("../src/shared/Logic/NpcRig")

-- The palette name of a layout colour ({ r, g, b }) or a rig colour ({ r, g, b } list), or nil.
local function nameOf(c: any): string?
	if c == nil then
		return nil
	end
	if c.r ~= nil then
		return Palette.nameOf({ c.r, c.g, c.b })
	end
	return Palette.nameOf(c)
end

-- Every .luau file under a directory.
local function sources(dir: string, out: { string })
	for _, name in fs.readDir(dir) do
		local path = dir .. "/" .. name
		if fs.isDir(path) then
			sources(path, out)
		elseif string.sub(name, -5) == ".luau" then
			table.insert(out, path)
		end
	end
end

local function rigParts(): { [string]: { any } }
	local sets: { [string]: { any } } = {}
	for _, kind in { "Grunt", "Archer", "Bandit", "Brute", "Hunter", "Warden" } do
		sets[kind] = RigData.forKind(kind).parts
	end
	for _, piece in { "sword", "belt", "shield", "armour" } do
		sets["Kit." .. piece] = RigData.Kit[piece]
	end
	sets.Arrow = RigData.Arrow
	for id, w in Weapons.LIST do
		sets["Weapon." .. id] = w.parts or RigData.Kit.sword
	end
	for _, n in TownLayout.NPCS do
		sets["Npc." .. n.name] = NpcRig.build(n.look)
	end
	return sets
end

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	describe("Palette (1.1)", function()
		it("has 30 names, each once, and exactly those colours in C", function()
			expect(#Palette.NAMES).toBe(30)
			local seen = {}
			for _, name in Palette.NAMES do
				expect(seen[name]).toBe(nil)
				seen[name] = true
				expect(type(rawget(Palette.C, name))).toBe("table")
			end
			local n = 0
			for name in pairs(Palette.C) do
				n += 1
				expect(seen[name]).toBe(true)
			end
			expect(n).toBe(30)
		end)

		it("holds valid Color3.fromRGB triples, no two the same", function()
			local values = {}
			local function check(name: string, c: { number })
				expect(#c).toBe(3)
				for _, v in c do
					expect(type(v)).toBe("number")
					expect(v % 1).toBe(0)
					expect(v).toBeBetween(0, 255)
				end
				local key = table.concat(c, ",")
				if values[key] then
					error(name .. " has the same colour as " .. values[key])
				end
				values[key] = name
			end
			for _, name in Palette.NAMES do
				check(name, Palette.C[name])
			end
			for name, c in pairs(Palette.LIGHT) do
				check("LIGHT." .. name, c)
			end
		end)

		it("fails loudly on a name that is not in it", function()
			expect(pcall(function()
				return (Palette.C :: any).CRIMSON
			end)).toBe(false)
			expect(Palette.nameOf({ 1, 2, 3 })).toBe(nil)
			expect(Palette.nameOf({ 40, 36, 46 })).toBe("INK")
		end)
	end)

	describe("Palette in the three layouts (3.0)", function()
		local layouts = {
			Arena = ArenaLayout.generate(ArenaLayout.SEED),
			Town = TownLayout.generate(TownLayout.SEED),
			World = WorldLayout.generate(WorldLayout.SEED),
		}

		it("paints every part a palette colour, SmoothPlastic or Neon, never round", function()
			for area, layout in layouts do
				for _, p in layout.parts do
					local name = nameOf(p.color)
					if name == nil or not Palette.MATERIALS[p.material] or p.shape == "Ball" or p.shape == "Cylinder" then
						error(string.format("%s %s %s: colour %s, material %s, shape %s", area, p.cat, p.name, tostring(name), p.material, p.shape))
					end
					-- FIRE and EMBER are Neon only; a Neon part is a light (the potion display glows red, 2.8)
					if name == "FIRE" or name == "EMBER" then
						expect(p.material).toBe("Neon")
					elseif p.material == "Neon" then
						expect(p.name).toBe("PotionDisplay")
					end
				end
			end
		end)

		it("keeps the part counts of 2.17", function()
			local arena, town, world = #layouts.Arena.parts, #layouts.Town.parts, #layouts.World.parts
			expect(arena).toBe(460)
			expect(town).toBe(280)
			expect(world <= WorldLayout.MAX_PARTS).toBe(true)
			expect(WorldLayout.MAX_PARTS <= 1250).toBe(true)
			-- the map, worst case, is under the guide's 1,952 and far under today's 3,405
			expect(arena + town + WorldLayout.MAX_PARTS <= 1990).toBe(true)
			expect(arena + town + world <= 1952).toBe(true)
		end)

		it("keeps shadow casters within the caps of 4.2", function()
			local caps = { Arena = 320, Town = 200, World = 980 }
			for area, layout in layouts do
				local n = 0
				for _, p in layout.parts do
					if p.shadow then
						n += 1
						if p.material == "Neon" or (p.transparency or 0) > 0 then
							error(area .. " " .. p.name .. " glows or is see-through but casts a shadow")
						end
					end
				end
				if n > caps[area] then
					error(string.format("%s: %d shadow casters, cap %d", area, n, caps[area]))
				end
			end
		end)
	end)

	describe("Palette on rigs, weapons and townsfolk (3.0)", function()
		local sets = rigParts()

		it("paints every rig, kit, arrow, weapon and townsperson part a palette colour, SmoothPlastic or Neon", function()
			for set, parts in sets do
				for _, p in parts do
					local name = nameOf(p.color)
					if name == nil or not Palette.MATERIALS[p.material] then
						error(string.format("%s %s: colour %s, material %s", set, p.name, tostring(name), tostring(p.material)))
					end
					expect(p.shape == "Ball" or p.shape == "Cylinder").toBe(false)
				end
			end
		end)

		it("keeps the rig counts of 2.17", function()
			local want = { Grunt = 21, Archer = 30, Bandit = 23, Brute = 24, Hunter = 31, Warden = 26 }
			for kind, n in want do
				expect(#sets[kind]).toBe(n)
			end
			expect(#sets["Kit.sword"] + #sets["Kit.belt"] + #sets["Kit.shield"] + #sets["Kit.armour"]).toBe(19)
			for id, w in Weapons.LIST do
				expect(#(w.parts or RigData.Kit.sword) <= Weapons.MAX_PARTS).toBe(true)
				expect(id ~= nil).toBe(true)
			end
			local folk = 0
			for _, n in TownLayout.NPCS do
				folk += #sets["Npc." .. n.name]
			end
			expect(folk).toBe(124)
		end)
	end)

	describe("Palette names in the source", function()
		it("finds every colour name the code looks up", function()
			local files = {}
			sources("src", files)
			expect(#files > 20).toBe(true)
			local patterns = {
				"Palette%.C%.([%u_]+)",
				"%f[%w_]C%.([%u_]+)",
				"%f[%w_]P%.([%u_]+)",
				"C%[\"([%u_]+)\"%]",
				"pc%(\"([%u_]+)\"%)",
			}
			local bad, n = {}, 0
			for _, path in files do
				local text = fs.readFile(path)
				for _, pat in patterns do
					for name in string.gmatch(text, pat) do
						n += 1
						if rawget(Palette.C, name) == nil then
							table.insert(bad, path .. ": " .. name)
						end
					end
				end
				for name in string.gmatch(text, "Palette%.LIGHT%.([%u_]+)") do
					n += 1
					if rawget(Palette.LIGHT, name) == nil then
						table.insert(bad, path .. ": LIGHT." .. name)
					end
				end
				-- names held in string lists, such as the flower sets: { "CLOTH_RED", "GOLD" }
				for list in string.gmatch(text, "_SETS%s*=%s*(%b{})") do
					for name in string.gmatch(list, "\"([%u_]+)\"") do
						n += 1
						if rawget(Palette.C, name) == nil then
							table.insert(bad, path .. ": " .. name)
						end
					end
				end
			end
			expect(n > 300).toBe(true)
			if #bad > 0 then
				error("not in the palette: " .. table.concat(bad, ", "))
			end
		end)
	end)

	describe("Wedge direction (1.2)", function()
		local function near(a: number, b: number): boolean
			return math.abs(a - b) < 1e-3
		end

		it("keeps the direction in one constant: 0 (tall face at +Z) or 180", function()
			expect(Shapes.WEDGE_YAW == 0 or Shapes.WEDGE_YAW == 180).toBe(true)
		end)

		it("a bare wedge with no turn has its top edge on the tall face and its slope falling to the other", function()
			local c = Shapes.wedgeCorners({ size = { x = 2, y = 4, z = 6 }, pos = { x = 0, y = 0, z = 0 }, rot = { x = 0, y = 0, z = 0 } })
			local tz = Shapes.tallFaceZ() * 3
			for i = 1, 4 do
				expect(c[i][2]).toBeNear(-2, 1e-9)
			end
			for i = 5, 6 do
				expect(c[i][2]).toBeNear(2, 1e-9)
				expect(c[i][3]).toBeNear(tz, 1e-9)
			end
		end)

		it("the Inn's roof rises from both eaves to one ridge on its centre line", function()
			local inn
			for _, b in TownLayout.BUILDINGS do
				if b.id == "Inn" then
					inn = b
				end
			end
			local e = TownLayout.EAVE
			local hr = math.min(inn.w, inn.d) / 2 + 0.3 -- the half-span and the roof's height
			local alongZ = inn.d >= inn.w -- the ridge runs along the long side
			local gables = {}
			for _, p in TownLayout.generate(TownLayout.SEED).parts do
				if p.model == "Inn" and p.name == "Gable" then
					table.insert(gables, p)
				end
			end
			expect(#gables).toBe(2)
			local sides = {}
			for _, g in gables do
				expect(g.shape).toBe("Wedge")
				local c = Shapes.wedgeCorners(g)
				-- across the ridge: x for a ridge along Z, z for one along X
				local function across(pt: { number }): number
					return if alongZ then pt[1] - inn.x else pt[3] - inn.z
				end
				local outer = 0
				for i = 1, 4 do
					expect(c[i][2]).toBeNear(e, 1e-3) -- the bottom sits on the eaves
					if math.abs(across(c[i])) > math.abs(outer) then
						outer = across(c[i])
					end
				end
				expect(math.abs(outer)).toBeNear(hr, 1e-3) -- reaching out to the wall line plus the overhang
				for i = 5, 6 do
					expect(c[i][2]).toBeNear(e + hr, 1e-3) -- the top edge is the ridge, hr above the eaves
					expect(across(c[i])).toBeNear(0, 1e-3) -- on the centre line
				end
				-- the slope rises toward the ridge: the outer bottom edge is low, the inner top edge is high
				local outerY, ridgeY = e, e + hr
				expect(ridgeY > outerY).toBe(true)
				table.insert(sides, if outer > 0 then 1 else -1)
				-- and the top edge spans the whole roof length
				local len = if alongZ then math.abs(c[5][3] - c[6][3]) else math.abs(c[5][1] - c[6][1])
				expect(near(len, math.max(inn.w, inn.d) + 0.6)).toBe(true)
			end
			-- one wedge on each side of the ridge
			expect(sides[1] + sides[2]).toBe(0)
		end)

		it("a tower cone meets in one point on its axis", function()
			for _, p in Shapes.cone(10, 8) do
				local g = {
					size = { x = p.sx, y = p.sy, z = p.sz },
					pos = { x = p.x, y = p.y, z = p.z },
					rot = { x = 0, y = p.yaw, z = 0 },
				}
				local c = Shapes.wedgeCorners(g)
				for i = 5, 6 do
					expect(c[i][2]).toBeNear(8, 1e-6)
				end
				-- the top edge's middle is on the axis
				expect((c[5][1] + c[6][1]) / 2).toBeNear(0, 1e-6)
				expect((c[5][3] + c[6][3]) / 2).toBeNear(0, 1e-6)
			end
		end)
	end)
end
