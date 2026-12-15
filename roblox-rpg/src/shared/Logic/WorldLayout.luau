--!strict
-- The land around the Training Yard and Emberford, and Thornwood, the forest zone north of the yard
-- (docs/superpowers/specs/2026-12-15-rpg-world-and-content.md, "World"). Pure, like the other layouts:
--
--   height(x, z)    the ground's top at a point (Terrain is written from this by BuildArena)
--   surface(x, z)   the Terrain material on top there
--   generate(seed)  every part (trees, rocks, bushes, flowers, camps, the ruined fort, lanterns, signs, road
--                   stones, the world's edge) in the ArenaLayout part shape, plus `rocks` (where each rock
--                   stands, with its size) and `lights`. Low-poly: palette colours, SmoothPlastic or Neon,
--                   Blocks and Wedges only (docs/superpowers/specs/2026-12-15-rpg-lowpoly-style.md)
--
-- The yard's floor top is y 0 and +Z is south (the town). The yard's north gate at (0, -78) opens onto the
-- Thornwood road, which winds north past three bandit camps to the ruined fort where the boss waits.
local WorldLayout = {}

WorldLayout.SEED = 4111
WorldLayout.BOUNDS = { x1 = -480, x2 = 480, z1 = -720, z2 = 400 } -- the playable land; mountains rim it
WorldLayout.VOXEL = 4
WorldLayout.FLOOR_Y = -16 -- the Terrain's bottom
WorldLayout.WATER_Y = -1.5
WorldLayout.ARENA = { x1 = -80, x2 = 80, z1 = -80, z2 = 80 } -- the yard's outer walls (its floor is parts)
WorldLayout.TOWN = { x1 = -52, x2 = 52, z1 = 76, z2 = 180 } -- the town's outer walls
WorldLayout.ZONE = { name = "Thornwood", x1 = -270, x2 = 270, z1 = -690, z2 = -82 }
WorldLayout.GATE = { x = 0, z = -78 } -- the yard's north gate
-- the road's centre line, from the north gate to the fort's gate
WorldLayout.ROAD = {
	{ 0, -80 }, { 0, -125 }, { 16, -175 }, { -8, -232 }, { -34, -288 }, { -14, -346 }, { 30, -404 },
	{ 26, -466 }, { 2, -522 }, { 0, -560 },
}
WorldLayout.ROAD_WIDTH = 12
-- bandit camps (enemy spawns, quests) and the fort (the boss); r is the flattened, tree-free radius
-- `enemies` are EnemyAi kinds spawned there (the boss stands at the fort's dais, the rest round the middle)
WorldLayout.CAMPS = {
	{ id = "Hollow", name = "Bandit Hollow", x = -100, z = -296, r = 26, enemies = { "Bandit", "Bandit", "Bandit", "Hunter" } },
	{ id = "Wolfden", name = "Wolf Den", x = 118, z = -392, r = 26, enemies = { "Bandit", "Bandit", "Brute", "Hunter" } },
	{ id = "Ridge", name = "Raider Ridge", x = -118, z = -478, r = 26, enemies = { "Brute", "Brute", "Hunter", "Hunter" } },
}
WorldLayout.FORT = {
	id = "Fort", name = "Thornwatch Ruins", x = 0, z = -612, r = 46, enemies = { "Warden", "Bandit", "Bandit", "Hunter" },
	boss = { x = 0, z = -634 }, -- in front of the dais
}
WorldLayout.LAKE = { x = 150, z = -232, r = 50 }
WorldLayout.MAX_PARTS = 1250

local floor, sqrt, abs, min, max = math.floor, math.sqrt, math.abs, math.min, math.max
local rad, cos, sin = math.rad, math.cos, math.sin

local function clamp01(v: number): number
	return if v < 0 then 0 elseif v > 1 then 1 else v
end
-- 0 at a, 1 at b (either order), smooth
local function smooth(a: number, b: number, v: number): number
	local t = clamp01((v - a) / (b - a))
	return t * t * (3 - 2 * t)
end
local function lerp(a: number, b: number, t: number): number
	return a + (b - a) * t
end

-- the same seeded generator as the other layouts
local function newRng(seed: number)
	local s = floor(abs(seed) * 7919 + 12345) % 2147483646 + 1
	local r = {}
	function r.u(a: number, b: number): number
		s = (s * 48271) % 2147483647
		return a + (b - a) * ((s - 1) / 2147483646)
	end
	return r
end

---------------------------------------------------------------------------- noise

-- value noise: a hash of the lattice point, smoothly blended
local function hash(ix: number, iz: number): number
	local n = (ix * 374761393 + iz * 668265263 + 1013904223) % 2147483647
	n = (n * (n % 65521 + 7621) + 13) % 2147483647
	return (n % 100003) / 100003
end
local function noise(x: number, z: number): number
	local ix, iz = floor(x), floor(z)
	local fx, fz = x - ix, z - iz
	local ux, uz = fx * fx * (3 - 2 * fx), fz * fz * (3 - 2 * fz)
	local a = lerp(hash(ix, iz), hash(ix + 1, iz), ux)
	local b = lerp(hash(ix, iz + 1), hash(ix + 1, iz + 1), ux)
	return lerp(a, b, uz) * 2 - 1
end
local function fbm(x: number, z: number): number
	return noise(x, z) * 0.6 + noise(x * 2.1 + 17, z * 2.1 - 9) * 0.28 + noise(x * 4.3 - 31, z * 4.3 + 5) * 0.12
end
WorldLayout.noise = fbm

---------------------------------------------------------------------------- distances

local function rectDist(x: number, z: number, r): number
	local dx = max(r.x1 - x, 0, x - r.x2)
	local dz = max(r.z1 - z, 0, z - r.z2)
	return sqrt(dx * dx + dz * dz)
end
local function inRect(x: number, z: number, r, grow: number?): boolean
	local g = grow or 0
	return x >= r.x1 - g and x <= r.x2 + g and z >= r.z1 - g and z <= r.z2 + g
end
WorldLayout.inRect = inRect

-- distance from (x, z) to the road's centre line, and how far along it (studs from the gate)
function WorldLayout.roadDist(x: number, z: number): (number, number)
	local best, along, run = math.huge, 0, 0
	local R = WorldLayout.ROAD
	for i = 1, #R - 1 do
		local ax, az, bx, bz = R[i][1], R[i][2], R[i + 1][1], R[i + 1][2]
		local dx, dz = bx - ax, bz - az
		local len2 = dx * dx + dz * dz
		local t = clamp01(((x - ax) * dx + (z - az) * dz) / len2)
		local px, pz = ax + dx * t, az + dz * t
		local d = sqrt((x - px) ^ 2 + (z - pz) ^ 2)
		if d < best then
			best, along = d, run + t * sqrt(len2)
		end
		run += sqrt(len2)
	end
	return best, along
end

local function coreDist(x: number, z: number): number
	return min(rectDist(x, z, WorldLayout.ARENA), rectDist(x, z, WorldLayout.TOWN))
end

-- the places that are flattened: camps and the fort
local function flats()
	local out = {}
	for _, c in WorldLayout.CAMPS do
		table.insert(out, c)
	end
	table.insert(out, WorldLayout.FORT)
	return out
end
local FLATS = flats()

---------------------------------------------------------------------------- height

-- the ground before camps and the lake are carved in
local function raw(x: number, z: number): number
	local B = WorldLayout.BOUNDS
	local edge = min(x - B.x1, B.x2 - x, z - B.z1, B.z2 - z)
	local core = coreDist(x, z)
	-- rolling hills, lower and gentler in Thornwood so the forest is walkable
	local zoneW = 1 - smooth(0, 70, rectDist(x, z, WorldLayout.ZONE))
	local amp = lerp(30, 12, zoneW)
	local hills = (fbm(x / 150, z / 150) * 0.5 + 0.5) * amp + fbm(x / 40 + 3, z / 40 - 7) * 1.6
	-- the land is flat by the walls, then rises
	local h = hills * smooth(14, 110, core)
	-- the road: pulled toward a gentle grade near its line
	local rd = WorldLayout.roadDist(x, z)
	local roadPull = 1 - smooth(WorldLayout.ROAD_WIDTH * 0.5, WorldLayout.ROAD_WIDTH * 1.6, rd)
	h = lerp(h, h * 0.45, roadPull)
	-- the rim of mountains at the world's edge
	h += smooth(110, 0, edge) * (70 + 30 * (fbm(x / 60, z / 60) * 0.5 + 0.5))
	return h
end

function WorldLayout.height(x: number, z: number): number
	if inRect(x, z, WorldLayout.ARENA) then
		return -8 -- under the yard's floor slab
	end
	local h = raw(x, z)
	for _, f in FLATS do
		local d = sqrt((x - f.x) ^ 2 + (z - f.z) ^ 2)
		if d < f.r + 24 then
			h = lerp(raw(f.x, f.z), h, smooth(f.r, f.r + 24, d))
		end
	end
	local L = WorldLayout.LAKE
	local dl = sqrt((x - L.x) ^ 2 + (z - L.z) ^ 2)
	if dl < L.r + 18 then
		h = lerp(-7 - 2 * (1 - dl / (L.r + 18)), h, smooth(L.r * 0.7, L.r + 18, dl))
	end
	return h
end

-- the ground's steepness at a point: rise over run, from the height 2 studs either way
function WorldLayout.slope(x: number, z: number): number
	local H = WorldLayout.height
	local gx = (H(x + 2, z) - H(x - 2, z)) / 4
	local gz = (H(x, z + 2) - H(x, z - 2)) / 4
	return sqrt(gx * gx + gz * gz)
end

function WorldLayout.inLake(x: number, z: number): boolean
	local L = WorldLayout.LAKE
	return sqrt((x - L.x) ^ 2 + (z - L.z) ^ 2) < L.r + 4
end

-- The Terrain material on top at (x, z), for a ground top `h` and steepness `slope` (pass them to save samples).
-- Bands follow height only (low-poly 1.4), so the colours change in clean contour lines.
function WorldLayout.surface(x: number, z: number, h: number?, slope: number?): string
	local y = h or WorldLayout.height(x, z)
	if WorldLayout.inLake(x, z) and y < WorldLayout.WATER_Y + 1.5 then
		return "Sand"
	end
	local rd = WorldLayout.roadDist(x, z)
	if rd < WorldLayout.ROAD_WIDTH * 0.5 then
		return "Mud"
	elseif rd < WorldLayout.ROAD_WIDTH * 0.7 then
		return "Ground"
	end
	local F = WorldLayout.FORT
	if sqrt((x - F.x) ^ 2 + (z - F.z) ^ 2) < F.r - 4 then
		return "Pavement"
	end
	for _, c in WorldLayout.CAMPS do
		if sqrt((x - c.x) ^ 2 + (z - c.z) ^ 2) < c.r - 6 then
			return "Mud"
		end
	end
	if y > 92 then
		return "Snow"
	elseif y > 40 or (slope or WorldLayout.slope(x, z)) > 0.9 then
		return "Rock"
	elseif y >= 18 then
		return "Ground"
	elseif y >= 6 then
		return "LeafyGrass"
	end
	return "Grass"
end

-- Is this a good spot for a tree, a rock or a bush: off the road, the camps, the fort, the lake, the walls
-- and the mountains? `clear` is the free radius it needs.
function WorldLayout.open(x: number, z: number, clear: number): boolean
	local B = WorldLayout.BOUNDS
	if not inRect(x, z, B, -20) then
		return false
	end
	if WorldLayout.roadDist(x, z) < WorldLayout.ROAD_WIDTH * 0.7 + clear then
		return false
	end
	if coreDist(x, z) < 10 + clear or inRect(x, z, { x1 = -12, x2 = 12, z1 = -100, z2 = -78 }) then
		return false
	end
	for _, f in FLATS do
		if sqrt((x - f.x) ^ 2 + (z - f.z) ^ 2) < f.r + clear then
			return false
		end
	end
	local L = WorldLayout.LAKE
	if sqrt((x - L.x) ^ 2 + (z - L.z) ^ 2) < L.r + 8 + clear then
		return false
	end
	return WorldLayout.height(x, z) < 60
end

---------------------------------------------------------------------------- parts

local Palette = if script then require(script.Parent.Palette) else (require :: any)("./Palette")
local Shapes = if script then require(script.Parent.Shapes) else (require :: any)("./Shapes")
local C = Palette.C
WorldLayout.PALETTE = C

local G: any

type Opt = {
	shape: string?,
	collide: boolean?,
	name: string?,
	rot: { number }?,
	transparency: number?,
	gui: any?,
	shadow: boolean?,
	neon: boolean?,
}

-- One part in palette colour `col`: SmoothPlastic, or Neon with opt.neon. Shadows by the rule in Shapes.
local function add(cat: string, x: number, y: number, z: number, sx: number, sy: number, sz: number, col: { number }, o: Opt?)
	local opt: Opt = o or {}
	local collide = if opt.collide == nil then false else opt.collide
	local rot = opt.rot or { 0, 0, 0 }
	local mat = if opt.neon then "Neon" else "SmoothPlastic"
	table.insert(G.parts, {
		cat = cat,
		model = G.model,
		name = opt.name or mat,
		shape = opt.shape or "Block",
		size = { x = sx, y = sy, z = sz },
		pos = { x = x, y = y, z = z },
		rot = { x = rot[1], y = rot[2], z = rot[3] },
		color = { r = col[1], g = col[2], b = col[3] },
		material = mat,
		collide = collide,
		query = collide,
		shadow = Shapes.castShadow(sx, sy, sz, Shapes.matrix(rot[1], rot[2], rot[3]), mat, opt.transparency, opt.shadow),
		transparency = opt.transparency,
		gui = opt.gui,
	})
end

-- A compound shape (Shapes.cone, tent, hex) with its origin at (x, y, z), turned `yaw` degrees about Y.
local function addPieces(cat: string, x: number, y: number, z: number, yaw: number, pieces: { any }, col: { number }, shape: string, o: Opt?)
	local c, s = cos(rad(yaw)), sin(rad(yaw))
	for _, q in pieces do
		local opt = table.clone(o or {}) :: Opt
		opt.shape = shape
		opt.rot = { 0, q.yaw + yaw, 0 }
		add(cat, x + c * q.x + s * q.z, y + q.y, z - s * q.x + c * q.z, q.sx, q.sy, q.sz, col, opt)
	end
end

local function model(name: string?, attrs: { [string]: any }?)
	if name then
		G.models[name] = { attrs = attrs or {} }
	end
	G.model = name
end

local GEM = Shapes.GEM

-- A tree on the ground at (x, z) (low-poly 2.1): "oak", "pine", "tallpine" or "birch". Exactly one Trunk.
local function tree(x: number, z: number, kind: string, s: number)
	local r = G.rng
	local y0 = WorldLayout.height(x, z) - 0.6
	model(nil)
	if kind == "pine" then
		add("Trees", x, y0 + 2 * s, z, 1.2 * s, 4 * s, 1.2 * s, C.WOOD_DARK, { rot = { 0, 45, 0 }, collide = true, name = "Trunk" })
		addPieces("Trees", x, y0 + 2.6 * s, z, 0, Shapes.cone(8 * s, 13 * s), C.LEAF_DARK, "Wedge", { name = "Cone" })
	elseif kind == "tallpine" then
		add("Trees", x, y0 + 2.5 * s, z, 1.4 * s, 5 * s, 1.4 * s, C.WOOD_DARK, { rot = { 0, 45, 0 }, collide = true, name = "Trunk" })
		addPieces("Trees", x, y0 + 3 * s, z, 0, Shapes.cone(10 * s, 10 * s), C.LEAF_DARK, "Wedge", { name = "Cone" })
		addPieces("Trees", x, y0 + 10 * s, z, 0, Shapes.cone(6.5 * s, 9 * s), C.LEAF, "Wedge", { name = "Cone" })
	elseif kind == "birch" then
		add("Trees", x, y0 + 5 * s, z, 0.9 * s, 10 * s, 0.9 * s, C.PLASTER, { rot = { 0, 45, 0 }, collide = true, name = "Trunk" })
		add("Trees", x, y0 + 11 * s, z, 3.6 * s, 6.5 * s, 3.6 * s, C.GRASS_HIGH, { rot = { 15, 45, 10 }, name = "Crown" })
	else
		local autumn = r.u(0, 1) < 0.14
		add("Trees", x, y0 + 4.25 * s, z, 1.4 * s, 8.5 * s, 1.4 * s, C.WOOD, { rot = { 0, 45, 0 }, collide = true, name = "Trunk" })
		add("Trees", x, y0 + 9.6 * s, z, 5 * s, 5 * s, 5 * s, if autumn then C.ROOF_RED else C.LEAF, { rot = GEM, name = "CrownLow" })
		add("Trees", x + 1.2 * s, y0 + 13.6 * s, z - 0.8 * s, 3.4 * s, 3.4 * s, 3.4 * s, if autumn then C.GOLD else C.GRASS_MID,
			{ rot = GEM, name = "CrownTop" })
	end
end

-- A rock on the ground at (x, z) (low-poly 2.2): "small", "medium" or "large".
local function rock(x: number, z: number, size: string, s: number, yaw: number)
	local y0 = WorldLayout.height(x, z)
	if size == "small" then
		add("Rocks", x, y0 + 0.35 * s, z, 2.2 * s, 1.4 * s, 1.8 * s, C.STONE, { rot = { 18, yaw, 12 }, collide = true, name = "RockA" })
	elseif size == "medium" then
		add("Rocks", x, y0 + 0.7 * s, z, 3.6 * s, 2.4 * s, 3.0 * s, C.STONE, { rot = { 14, yaw, 10 }, collide = true, name = "RockA" })
		add("Rocks", x + 0.9 * s, y0 + 1.9 * s, z + 0.4 * s, 2.2 * s, 1.6 * s, 2.0 * s, C.STONE_LIGHT, { rot = { -16, yaw + 40, 20 }, name = "RockB" })
	else
		add("Rocks", x, y0 + 1.4 * s, z, 6 * s, 4 * s, 5 * s, C.STONE_DARK, { rot = { 10, yaw, 8 }, collide = true, name = "RockA" })
		add("Rocks", x + 1.4 * s, y0 + 3.2 * s, z - 0.4 * s, 4 * s, 3 * s, 3.6 * s, C.STONE, { rot = { 20, yaw + 35, -15 }, collide = true, name = "RockB" })
		add("Rocks", x - 0.6 * s, y0 + 4.6 * s, z + 0.5 * s, 2.4 * s, 1.8 * s, 2.2 * s, C.STONE_LIGHT, { rot = { -12, yaw + 70, 22 }, name = "RockC" })
	end
end

local FLOWER_SETS = { { "CLOTH_RED", "GOLD" }, { "CLOTH_CREAM", "GOLD" }, { "CLOTH_RED", "CLOTH_CREAM" } }

-- A flower patch (low-poly 2.3), the `i`th, on the ground at (x, z).
local function flowers(x: number, z: number, yaw: number, i: number)
	local y0 = WorldLayout.height(x, z)
	local set = FLOWER_SETS[(i - 1) % 3 + 1]
	local c, s = cos(rad(yaw)), sin(rad(yaw))
	add("Flowers", x, y0 + 0.15, z, 2.4, 0.5, 2.0, C.GRASS_MID, { rot = { 0, yaw, 0 }, name = "FlowerBase", shadow = false })
	add("Flowers", x + c * -0.5 + s * 0.2, y0 + 0.75, z + s * 0.5 + c * 0.2, 0.9, 0.9, 0.9, C[set[1]], { rot = GEM, name = "BloomA", shadow = false })
	add("Flowers", x + c * 0.6 + s * -0.3, y0 + 0.7, z - s * 0.6 + c * -0.3, 0.8, 0.8, 0.8, C[set[2]], { rot = GEM, name = "BloomB", shadow = false })
end

local function lantern(x: number, z: number, i: number)
	local y0 = WorldLayout.height(x, z)
	model("RoadLantern" .. i)
	add("Road", x, y0 + 3.4, z, 0.6, 6.8, 0.6, C.WOOD_DARK, { collide = true, name = "Post" })
	add("Road", x, y0 + 7.4, z, 0.9, 1.1, 0.9, C.FIRE, { neon = true, name = "Lantern", transparency = 0.1 })
	add("Road", x, y0 + 8.15, z, 1.4, 0.4, 1.4, C.WOOD_DARK, { rot = { 0, 45, 0 }, name = "Cap" })
	table.insert(G.lights, { x = x, y = y0 + 7.4, z = z, lamp = true })
end

-- a signpost; its words face +Z (Back), toward someone walking north from the yard
local function sign(x: number, z: number, lines: { string }, i: number)
	local y0 = WorldLayout.height(x, z)
	model("Sign" .. i)
	add("Road", x, y0 + 2.6, z, 0.5, 5.2, 0.5, C.WOOD_DARK, { collide = true, name = "SignPost" })
	add("Road", x, y0 + 4.4, z + 0.4, 6.5, 2, 0.3, C.WOOD_LIGHT, {
		name = "SignBoard",
		gui = { face = "Back", lines = lines, color = C.INK },
	})
end

-- a bandit camp (low-poly 2.11): a broken palisade, tents, a fire, crates and a banner
local function camp(c)
	local r = G.rng
	local y0 = WorldLayout.height(c.x, c.z)
	model(c.id)
	-- palisade stakes on a ring with two gaps
	for k = 0, 17 do
		local a = rad(k * 20 + 10)
		if k % 9 ~= 0 then -- two gaps
			local px, pz = c.x + cos(a) * (c.r - 2), c.z + sin(a) * (c.r - 2)
			local h = r.u(5, 7.5)
			add("Camps", px, WorldLayout.height(px, pz) + h / 2 - 0.5, pz, 1.2, h, 1.2, C.WOOD,
				{ rot = { 0, 45, r.u(-6, 6) }, collide = true, name = "Stake" })
		end
	end
	-- two tents, a ridge pole on each
	for i, a in { 40, 200 } do
		local tx, tz = c.x + cos(rad(a)) * 11, c.z + sin(rad(a)) * 11
		local yaw = -a + 90
		local col = if i == 1 then C.CLOTH_CREAM else C.CLOTH_RED
		local halves = Shapes.tent(8, 4.8, 6)
		addPieces("Camps", tx, y0, tz, yaw, { halves[1] }, col, "Wedge", { collide = true, name = "TentL" })
		addPieces("Camps", tx, y0, tz, yaw, { halves[2] }, col, "Wedge", { collide = true, name = "TentR" })
		add("Camps", tx, y0 + 4.9, tz, 8.6, 0.4, 0.4, C.WOOD_DARK, { rot = { 0, yaw, 0 }, name = "Ridge" })
	end
	-- the fire
	add("Camps", c.x, y0 + 0.25, c.z, 3.6, 0.5, 3.6, C.STONE_DARK, { rot = { 0, 45, 0 }, name = "FireRing" })
	add("Camps", c.x, y0 + 0.8, c.z, 3.2, 0.6, 0.6, C.WOOD_DARK, { rot = { 0, 35, 0 }, name = "Firewood" })
	add("Camps", c.x, y0 + 0.8, c.z, 3.2, 0.6, 0.6, C.WOOD_DARK, { rot = { 0, -40, 0 }, name = "Firewood" })
	add("Camps", c.x, y0 + 1.6, c.z, 1.3, 1.3, 1.3, C.FIRE, { neon = true, rot = GEM, name = "Flame" })
	table.insert(G.lights, { x = c.x, y = y0 + 2.2, z = c.z, flame = { x = c.x, y = y0 + 1.1, z = c.z } })
	-- crates, logs to sit on, a banner
	for k = 1, 3 do
		local a = rad(110 + k * 22)
		local s = r.u(2.2, 3)
		local px, pz = c.x + cos(a) * 15, c.z + sin(a) * 15
		add("Camps", px, y0 + s / 2, pz, s, s, s, C.WOOD_LIGHT, { rot = { 0, r.u(0, 90), 0 }, collide = true, name = "Crate" })
	end
	for _, a in { 300, 340 } do
		local px, pz = c.x + cos(rad(a)) * 6, c.z + sin(rad(a)) * 6
		add("Camps", px, y0 + 0.55, pz, 4, 1.1, 1.1, C.WOOD, { rot = { 0, a + 90, 0 }, collide = true, name = "SeatLog" })
	end
	local bx, bz = c.x + cos(rad(260)) * 16, c.z + sin(rad(260)) * 16
	add("Camps", bx, y0 + 5, bz, 0.5, 10, 0.5, C.WOOD_DARK, { collide = true, name = "BannerPole" })
	add("Camps", bx + 1.4, y0 + 8.2, bz, 2.6, 3.2, 0.12, C.CLOTH_RED, { name = "Banner" })
	model(nil)
end

-- Thornwatch Ruins (low-poly 2.11): a broken ring of wall, stumps of towers, braziers and the boss's dais
local function fort()
	local F = WorldLayout.FORT
	local r = G.rng
	local y0 = WorldLayout.height(F.x, F.z)
	model("FortWalls")
	local n = 20
	for k = 0, n - 1 do
		local a = rad(k * 360 / n)
		-- the gate faces the road (south, +Z): leave a gap there
		if not (abs(math.deg(a) - 90) < 12) then
			local px, pz = F.x + cos(a) * F.r, F.z + sin(a) * F.r
			local low = k % 3 == 0
			local h = if low then r.u(3, 6) else r.u(8, 14)
			local len = 2 * math.pi * F.r / n + 0.6
			add("Fort", px, y0 + h / 2 - 1, pz, len, h, 3.2, if low then C.STONE_DARK else C.STONE,
				{ rot = { 0, -math.deg(a) + 90, 0 }, collide = true, name = "Wall" })
		end
	end
	for k = 0, 3 do
		local a = rad(45 + 90 * k)
		local px, pz = F.x + cos(a) * (F.r + 1), F.z + sin(a) * (F.r + 1)
		local h = r.u(14, 20)
		add("Fort", px, y0 + h / 2 - 1, pz, 8, h, 8, C.STONE_DARK, { rot = { 0, 45, 0 }, collide = true, name = "Tower" })
	end
	-- gate pillars
	for _, s in { -1, 1 } do
		add("Fort", F.x + s * 7.5, y0 + 7, F.z + F.r, 3, 16, 3, C.STONE_LIGHT, { collide = true, name = "GatePillar" })
	end
	-- braziers around the dais
	model("FortKeep")
	for k = 0, 3 do
		local a = rad(45 + 90 * k)
		local px, pz = F.x + cos(a) * 20, F.z + sin(a) * 20
		add("Fort", px, y0 + 2, pz, 1.2, 4, 1.2, C.IRON, { rot = { 0, 45, 0 }, collide = true, name = "BrazierStem" })
		add("Fort", px, y0 + 4.4, pz, 3, 0.8, 3, C.IRON, { rot = { 0, 45, 0 }, name = "BrazierBowl" })
		add("Fort", px, y0 + 5.4, pz, 1.6, 1.6, 1.6, C.FIRE, { neon = true, rot = GEM, name = "Flame" })
		table.insert(G.lights, { x = px, y = y0 + 6.5, z = pz, flame = { x = px, y = y0 + 5.3, z = pz } })
	end
	-- the dais (a hexagon 20.8 across) and a broken throne at the far end
	addPieces("Fort", F.x, y0 + 0.5, F.z - 30, 0, Shapes.hex(12, 1), C.STONE_DARK, "Block", { collide = true, name = "Dais" })
	add("Fort", F.x, y0 + 3, F.z - 34, 8, 5, 3, C.STONE, { collide = true, name = "Throne" })
	add("Fort", F.x, y0 + 7, F.z - 35, 6, 4, 1.5, C.STONE, { collide = true, name = "ThroneBack" })
	add("Fort", F.x, y0 + 9.6, F.z - 35, 1.6, 1.6, 1.6, C.GOLD, { rot = { 0, 0, 45 }, name = "Crest" })
	model(nil)
end

-- a broken bit of old wall, a pillar and fallen stones in the woods
local function ruin(x: number, z: number, i: number)
	local r = G.rng
	local y0 = WorldLayout.height(x, z)
	local yaw = r.u(0, 180)
	model("Ruin" .. i)
	add("Ruins", x, y0 + 2.5, z, r.u(8, 12), r.u(3.5, 6), 2, C.STONE, { rot = { 0, yaw, 0 }, collide = true, name = "OldWall" })
	add("Ruins", x + cos(rad(yaw)) * 6, y0 + 4, z - sin(rad(yaw)) * 6, 2.4, 8, 2.4, C.STONE_LIGHT,
		{ rot = { 0, yaw + 45, 0 }, collide = true, name = "Pillar" })
	add("Ruins", x - cos(rad(yaw)) * 5, y0 + 0.6, z + sin(rad(yaw)) * 5, 3, 1.2, 2, C.STONE,
		{ rot = { r.u(8, 20), yaw + 30, r.u(8, 20) }, collide = true, name = "Rubble" })
	-- fallen off the wall, lying in front of it
	add("Ruins", x + sin(rad(yaw)) * 3.5, y0 + 1, z + cos(rad(yaw)) * 3.5, 2.4, 2.4, 5, C.STONE_LIGHT,
		{ rot = { 0, yaw + 70, 8 }, name = "FallenBlock" })
	model(nil)
end

-- A plank bridge (low-poly 2.11), the deck along Z, origin at the middle of the span. The map has no stream
-- yet; BRIDGES lists where one goes when it does ({ x, z }), and generate builds each.
WorldLayout.BRIDGES = {} :: { { number } }
local function bridge(x: number, z: number, i: number)
	local y0 = WorldLayout.height(x, z)
	model("Bridge" .. i)
	add("Bridge", x, y0 + 1.6, z, 6, 0.6, 6, C.WOOD_LIGHT, { collide = true, name = "DeckMid" })
	add("Bridge", x, y0 + 0.9, z - 5.6, 6, 0.6, 5.4, C.WOOD_LIGHT, { rot = { 15, 0, 0 }, collide = true, name = "DeckN" })
	add("Bridge", x, y0 + 0.9, z + 5.6, 6, 0.6, 5.4, C.WOOD_LIGHT, { rot = { -15, 0, 0 }, collide = true, name = "DeckS" })
	for _, s in { -1, 1 } do
		add("Bridge", x + s * 3.2, y0 + 1.6, z - 8.2, 0.5, 3.2, 0.5, C.WOOD_DARK, { name = "BridgePost" })
		add("Bridge", x + s * 3.2, y0 + 1.6, z + 8.2, 0.5, 3.2, 0.5, C.WOOD_DARK, { name = "BridgePost" })
		add("Bridge", x + s * 3.2, y0 + 3.5, z, 0.5, 3.2, 0.5, C.WOOD_DARK, { name = "BridgePost" })
		add("Bridge", x + s * 3.2, y0 + 3.95, z - 4.1, 0.3, 0.3, 8.42, C.WOOD, { rot = { 13, 0, 0 }, name = "BridgeRail" })
		add("Bridge", x + s * 3.2, y0 + 3.95, z + 4.1, 0.3, 0.3, 8.42, C.WOOD, { rot = { -13, 0, 0 }, name = "BridgeRail" })
	end
	model(nil)
end

---------------------------------------------------------------------------- generate

WorldLayout.TREES = 150 -- trunks (the spec needs 150)
WorldLayout.MAX_PINES = 70
WorldLayout.MAX_TALL_PINES = 12
WorldLayout.BUSHES = 120
WorldLayout.ROCKS = 90
WorldLayout.ROCK_CAPS = { small = 50, medium = 30, large = 10 }
WorldLayout.FLOWERS = 20
WorldLayout.ROAD_STONES = 46

function WorldLayout.generate(seed: number?)
	G = { rng = newRng(seed or WorldLayout.SEED), parts = {}, models = {}, model = nil, lights = {}, rocks = {} }
	local r = G.rng
	local B = WorldLayout.BOUNDS
	local Z = WorldLayout.ZONE

	-- road: lanterns every ~70 studs, a flat stone every 11, signs at the gate and the fork to the ruins
	local R = WorldLayout.ROAD
	local run, nextAt, li = 0, 30, 0
	local stoneAt, stones = 11, 0
	for i = 1, #R - 1 do
		local ax, az, bx, bz = R[i][1], R[i][2], R[i + 1][1], R[i + 1][2]
		local len = sqrt((bx - ax) ^ 2 + (bz - az) ^ 2)
		local nx, nz = -(bz - az) / len, (bx - ax) / len
		while nextAt <= run + len do
			local t = (nextAt - run) / len
			local px, pz = ax + (bx - ax) * t, az + (bz - az) * t
			-- to the side of the road, alternating
			local side = if li % 2 == 0 then 1 else -1
			li += 1
			lantern(px + nx * side * 8, pz + nz * side * 8, li)
			nextAt += 72
		end
		model(nil)
		while stoneAt <= run + len and stones < WorldLayout.ROAD_STONES do
			local t = (stoneAt - run) / len
			local off = r.u(-3, 3)
			local px, pz = ax + (bx - ax) * t + nx * off, az + (bz - az) * t + nz * off
			add("Road", px, WorldLayout.height(px, pz) + 0.05, pz, r.u(1.8, 2.8), 0.6, r.u(1.4, 2.2), C.STONE_LIGHT,
				{ rot = { 0, r.u(0, 360), 0 }, name = "RoadStone", shadow = false })
			stones += 1
			stoneAt += 11
		end
		run += len
	end
	sign(9, -98, { "THORNWOOD", "Bandit camps ahead" }, 1)
	sign(-11, -548, { "THORNWATCH RUINS", "Turn back, traveller" }, 2)

	camp(WorldLayout.CAMPS[1])
	camp(WorldLayout.CAMPS[2])
	camp(WorldLayout.CAMPS[3])
	fort()
	for i, b in WorldLayout.BRIDGES do
		bridge(b[1], b[2], i)
	end

	local ri = 0
	for _, p in { { -60, -160 }, { 70, -300 }, { -190, -380 }, { 190, -520 }, { -40, -440 }, { 210, -140 } } do
		if WorldLayout.open(p[1], p[2], 6) then
			ri += 1
			ruin(p[1], p[2], ri)
		end
	end

	-- trees: thick in Thornwood, scattered on the meadows round the town and the yard
	local placed = {}
	local function free(x: number, z: number, d: number): boolean
		for _, q in placed do
			if (q[1] - x) ^ 2 + (q[2] - z) ^ 2 < d * d then
				return false
			end
		end
		return true
	end
	local trees, tries, pines, tall = 0, 0, 0, 0
	while trees < WorldLayout.TREES and tries < 6000 do
		tries += 1
		local inZone = r.u(0, 1) < 0.74
		local x, z
		if inZone then
			x, z = r.u(Z.x1, Z.x2), r.u(Z.z1, Z.z2)
		else
			x, z = r.u(B.x1, B.x2), r.u(-120, B.z2)
		end
		if WorldLayout.open(x, z, 4) and free(x, z, 11) then
			table.insert(placed, { x, z })
			local roll = r.u(0, 1)
			local kind
			if inZone then
				kind = if roll < 0.5 then "pine" elseif roll < 0.86 then "oak" else "birch"
			else
				kind = if roll < 0.15 then "pine" elseif roll < 0.65 then "oak" else "birch"
			end
			if kind == "pine" then
				if pines >= WorldLayout.MAX_PINES then
					kind = "oak"
				else
					pines += 1
					if inZone and tall < WorldLayout.MAX_TALL_PINES and r.u(0, 1) < 0.2 then
						kind = "tallpine"
						tall += 1
					end
				end
			end
			tree(x, z, kind, r.u(0.85, 1.3))
			trees += 1
		end
	end
	-- bushes: dark in Thornwood, lighter on the meadows
	local bushes = 0
	for _ = 1, 400 do
		if bushes >= WorldLayout.BUSHES then
			break
		end
		local x, z = r.u(Z.x1, Z.x2), r.u(Z.z1, B.z2 - 60)
		if WorldLayout.open(x, z, 2) and free(x, z, 5) then
			table.insert(placed, { x, z })
			local b = r.u(2.4, 4)
			local col = if inRect(x, z, Z) then C.LEAF_DARK else C.LEAF
			add("Bushes", x, WorldLayout.height(x, z) + 0.3 * b, z, 1.4 * b, 0.9 * b, 1.2 * b, col,
				{ rot = { 12, r.u(0, 360), 8 }, name = "Bush", shadow = false })
			bushes += 1
		end
	end
	-- rocks: chunky parts, three sizes
	local rocks = 0
	local sizes = { small = 0, medium = 0, large = 0 }
	local caps = WorldLayout.ROCK_CAPS
	for _ = 1, 900 do
		if rocks >= WorldLayout.ROCKS then
			break
		end
		local x, z = r.u(B.x1 + 30, B.x2 - 30), r.u(B.z1 + 30, B.z2 - 30)
		if WorldLayout.open(x, z, 3) and free(x, z, 7) then
			table.insert(placed, { x, z })
			local roll = r.u(0, 1)
			local size = if roll < 0.55 then "small" elseif roll < 0.88 then "medium" else "large"
			if sizes[size] >= caps[size] then
				size = if sizes.small < caps.small then "small" elseif sizes.medium < caps.medium then "medium" else "large"
			end
			sizes[size] += 1
			local s, yaw = r.u(0.8, 1.3), r.u(0, 360)
			rock(x, z, size, s, yaw)
			table.insert(G.rocks, { x = x, y = WorldLayout.height(x, z), z = z, size = size, s = s })
			rocks += 1
		end
	end
	-- flower patches on the meadows (not in Thornwood)
	local patches = 0
	for _ = 1, 600 do
		if patches >= WorldLayout.FLOWERS then
			break
		end
		local x, z = r.u(B.x1, B.x2), r.u(-120, B.z2)
		if not inRect(x, z, Z) and WorldLayout.open(x, z, 2) and free(x, z, 4) then
			table.insert(placed, { x, z })
			patches += 1
			flowers(x, z, r.u(0, 360), patches)
		end
	end

	-- the world's edge: tall invisible walls inside the mountains
	model("WorldEdge")
	local cx, cz = (B.x1 + B.x2) / 2, (B.z1 + B.z2) / 2
	local w, d = B.x2 - B.x1, B.z2 - B.z1
	for _, e in {
		{ cx, B.z1 + 10, w, 4 }, { cx, B.z2 - 10, w, 4 }, { B.x1 + 10, cz, 4, d }, { B.x2 - 10, cz, 4, d },
	} do
		add("Edge", e[1], 120, e[2], e[3], 300, e[4], C.INK, { collide = true, transparency = 1, name = "Edge" })
	end
	model(nil)

	local out = { parts = G.parts, models = G.models, lights = G.lights, rocks = G.rocks }
	G = nil
	return out
end

return WorldLayout
