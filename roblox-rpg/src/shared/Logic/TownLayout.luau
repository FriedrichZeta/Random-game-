--!strict
-- Emberford, the town hub south of the Training Yard (docs/superpowers/specs/2026-12-15-rpg-town-hub.md).
-- Pure: returns part specs in the same shape as ArenaLayout, Terrain fills, spawn pads, lamps and the
-- townsfolk. The floor top is y = 0; +Z is south; the yard's south gate is at (0, 76).

local TownLayout = {}

TownLayout.SEED = 2207
TownLayout.RECT = { x1 = -48, x2 = 48, z1 = 80, z2 = 176 } -- walkable inside the town walls
TownLayout.WALL_HEIGHT = 32
TownLayout.EAVE = 12
TownLayout.PROP_TOP = 4.6 -- the highest standable prop; 4.6 + a 7.2 jump stays under the eaves
TownLayout.SHOP_RANGE = 14 -- how near a shopkeeper (Mira, Garrick) a player must stand to trade
TownLayout.PLAZA = { x = 0, z = 124 }

local floor, sqrt = math.floor, math.sqrt

-- The same seeded generator as ArenaLayout (modules here don't require each other).
local function newRng(seed: number)
	local s = floor(math.abs(seed) * 7919 + 12345) % 2147483646 + 1
	local r = {}
	function r.u(a: number, b: number): number
		s = (s * 48271) % 2147483647
		return a + (b - a) * ((s - 1) / 2147483646)
	end
	return r
end

function TownLayout.contains(x: number, z: number, grow: number?): boolean
	local g = grow or 0
	local r = TownLayout.RECT
	return x >= r.x1 - g and x <= r.x2 + g and z >= r.z1 - g and z <= r.z2 + g
end

---------------------------------------------------------------------------- palette

local C = {
	STONE = { 132, 124, 112 },
	STONE_D = { 104, 98, 92 },
	PLASTER = { 214, 200, 172 },
	PLASTER_B = { 200, 184, 156 },
	TIMBER = { 84, 56, 34 },
	ROOF = { 120, 62, 46 },
	ROOF_B = { 92, 70, 58 },
	DOOR = { 70, 46, 28 },
	WINDOW = { 255, 196, 120 },
	WOOD = { 112, 76, 46 },
	CLOTH_RED = { 156, 48, 44 },
	CLOTH_CREAM = { 226, 214, 186 },
	WATER = { 64, 120, 150 },
	IRON = { 46, 46, 50 },
	LAMP = { 255, 200, 120 },
	LEAF = { 78, 112, 58 },
	LEAF_B = { 92, 124, 64 },
	IVY = { 70, 98, 52 },
	PAD = { 196, 164, 88 },
	GOLD = { 196, 156, 60 },
	POTION = { 200, 40, 52 },
	EMBER = { 255, 120, 40 },
	SIGN_TEXT = { 240, 228, 200 },
}
TownLayout.PALETTE = C

---------------------------------------------------------------------------- data

-- Buildings: id, centre, width (x), depth (z), the side the door faces, an optional sign.
TownLayout.BUILDINGS = {
	{ id = "Shop", x = -34, z = 124, w = 14, d = 16, door = "E", sign = { "MIRA'S GOODS" } },
	{ id = "Inn", x = 33, z = 124, w = 16, d = 18, door = "W", sign = { "THE EMBER TANKARD" } },
	{ id = "Hall", x = 0, z = 160, w = 18, d = 14, door = "N", sign = { "ELDER'S HALL" } },
	{ id = "HouseNW", x = -32, z = 96, w = 14, d = 12, door = "E" },
	{ id = "Smithy", x = 32, z = 96, w = 14, d = 12, door = "W", sign = { "GARRICK'S FORGE" } },
	{ id = "HouseSW", x = -32, z = 156, w = 14, d = 14, door = "E" },
	{ id = "HouseSE", x = 32, z = 156, w = 14, d = 14, door = "W" },
}

TownLayout.SPAWNS = { { -12, 116 }, { 12, 116 }, { -12, 132 }, { 12, 132 } }

-- Lamp posts: the lantern hangs toward (ax, az) from the pole.
TownLayout.LAMPS = {
	{ -18, 106, 1, 0 },
	{ 18, 106, -1, 0 },
	{ -18, 142, 1, 0 },
	{ 18, 142, -1, 0 },
	{ -10, 86, 1, 0 },
	{ 10, 86, -1, 0 },
	{ -10, 98, 1, 0 },
	{ 10, 98, -1, 0 },
}
TownLayout.LAMP_ARM = 1.4
TownLayout.LAMP_Y = 8.9

TownLayout.TREES = { { -42, 106 }, { -42, 140 }, { 42, 106 }, { 42, 140 }, { -20, 170 }, { 20, 170 } }

-- Terrain fills, in order (a later fill replaces an earlier one): material, centre, size.
TownLayout.TERRAIN = {
	{ material = "Grass", cx = 0, cy = -2, cz = 130, sx = 104, sy = 4, sz = 100 },
	{ material = "Cobblestone", cx = 0, cy = -2, cz = 92, sx = 16, sy = 4, sz = 24 },
	{ material = "Cobblestone", cx = 0, cy = -2, cz = 124, sx = 40, sy = 4, sz = 40 },
	{ material = "Cobblestone", cx = -24, cy = -2, cz = 124, sx = 8, sy = 4, sz = 16 },
	{ material = "Cobblestone", cx = 24, cy = -2, cz = 124, sx = 8, sy = 4, sz = 16 },
	{ material = "Cobblestone", cx = 0, cy = -2, cz = 148, sx = 8, sy = 4, sz = 8 },
}

-- The townsfolk. `face` is the direction they look; `prompt` is the ProximityPrompt's action.
TownLayout.NPCS = {
	{
		id = "Mira",
		name = "Mira",
		title = "Merchant",
		x = -25,
		z = 124,
		face = { 1, 0 },
		prompt = "Shop",
		shop = "goods", -- Mira's goods (Shop.luau)
		look = { shirt = { 120, 70, 96 }, pants = { 74, 60, 52 }, skin = { 224, 176, 140 } },
		extras = "Mira",
		lines = {
			"Welcome to Mira's Goods! Coins only, no credit.",
		},
	},
	{
		id = "Garrick",
		name = "Garrick",
		title = "Blacksmith",
		x = 18.5,
		z = 100.5,
		face = { -1, 0 },
		prompt = "Shop",
		shop = "weapons", -- Garrick's Forge (Weapons.luau)
		look = { shirt = { 96, 74, 60 }, pants = { 58, 50, 44 }, skin = { 190, 132, 98 } },
		extras = "Garrick",
		lines = {
			"Garrick's Forge. Every blade here I hammered myself.",
		},
	},
	{
		id = "Bram",
		name = "Bram",
		title = "Innkeeper",
		x = 22.5,
		z = 129.5,
		face = { -1, 0 },
		prompt = "Talk",
		look = { shirt = { 150, 120, 84 }, pants = { 62, 54, 48 }, skin = { 196, 140, 104 } },
		extras = "Bram",
		lines = {
			"Welcome to the Ember Tankard, traveller.",
			"Chain your swings. Three hits, and the last one lands hardest.",
			"Press Q to dodge. Nothing can hit you mid-roll, but it costs stamina. Hold Shift to run.",
			"E, R and F are your sword arts. They cost mana, so pick your moment.",
			"Carry potions. Press G to drink one when it gets rough.",
		},
	},
	{
		id = "Oswin",
		name = "Elder Oswin",
		title = "Town Elder",
		x = 6,
		z = 148,
		face = { 0, -1 },
		prompt = "Talk",
		look = { shirt = { 54, 62, 104 }, pants = { 44, 50, 86 }, skin = { 230, 190, 160 } },
		extras = "Oswin",
		lines = {
			"Emberford stands because the old Training Yard holds.",
			"Bandits have dug into its pits, just through the north gate.",
			"Grow strong there. Every bandit you beat makes you stronger.",
			"Spend your coins with Mira, or see Garrick at the forge for a new weapon.",
		},
	},
	{
		id = "Hale",
		name = "Captain Hale",
		title = "Gate Guard",
		x = 10,
		z = 84,
		face = { -1, 0 },
		prompt = "Talk",
		look = { shirt = { 80, 84, 92 }, pants = { 58, 56, 60 }, skin = { 206, 150, 112 } },
		extras = "Hale",
		lines = {
			"Off to the yard? Mind yourself.",
			"Grunts glow red before they slam. Step out of the red circle.",
			"Archers show a red line before they shoot. Move sideways when the tip flashes.",
			"The paved square just inside the gate is safe. They won't follow you there.",
		},
	},
}

function TownLayout.npc(id: string): any?
	for _, n in TownLayout.NPCS do
		if n.id == id then
			return n
		end
	end
	return nil
end

-- Lamp light positions, in the torch pool's shape ({x, y, z, lamp = true}).
function TownLayout.lights(): { any }
	local out = {}
	for _, l in TownLayout.LAMPS do
		table.insert(out, { x = l[1] + l[3] * TownLayout.LAMP_ARM, y = TownLayout.LAMP_Y, z = l[2] + l[4] * TownLayout.LAMP_ARM, lamp = true })
	end
	return out
end

---------------------------------------------------------------------------- part builder

local G: any

local function clampC(v: number): number
	return math.clamp(floor(v + 0.5), 0, 255)
end
local function jitter(c, amt: number)
	local r = G.rng
	return { clampC(c[1] + r.u(-amt, amt)), clampC(c[2] + r.u(-amt, amt)), clampC(c[3] + r.u(-amt, amt)) }
end

type Opt = {
	shape: string?,
	collide: boolean?,
	query: boolean?,
	transparency: number?,
	name: string?,
	gui: any?,
	shadow: boolean?,
	rot: { number }?,
}

local function add(cat: string, x: number, y: number, z: number, sx: number, sy: number, sz: number, col, mat: string, o: Opt?)
	local opt: Opt = o or {}
	local collide = if opt.collide == nil then false else opt.collide
	local rot = opt.rot or { 0, 0, 0 }
	local small = math.min(sx, sy, sz) < 1
	local p = {
		cat = cat,
		model = G.model,
		name = opt.name or mat,
		shape = opt.shape or "Block",
		size = { x = sx, y = sy, z = sz },
		pos = { x = x, y = y, z = z },
		rot = { x = rot[1], y = rot[2], z = rot[3] },
		color = { r = clampC(col[1]), g = clampC(col[2]), b = clampC(col[3]) },
		material = mat,
		collide = collide,
		query = if opt.query == nil then collide else opt.query,
		shadow = if small or (opt.transparency or 0) >= 1 then false else (if opt.shadow == nil then true else opt.shadow),
		transparency = opt.transparency,
		gui = opt.gui,
	}
	table.insert(G.parts, p)
	return p
end

local function model(name: string?, attrs: { [string]: any }?)
	if name then
		G.models[name] = { attrs = attrs or {} }
	end
	G.model = name
end

local V = { 0, 0, 90 } -- a Cylinder's length along Y

---------------------------------------------------------------------------- walls and gate

local function buildWalls()
	model("TownWalls")
	local h = TownLayout.WALL_HEIGHT
	add("Walls", -50, h / 2, 130, 4, h, 100, jitter(C.STONE_D, 4), "Cobblestone", { collide = true, name = "WestWall" })
	add("Walls", 50, h / 2, 130, 4, h, 100, jitter(C.STONE_D, 4), "Cobblestone", { collide = true, name = "EastWall" })
	add("Walls", 0, h / 2, 178, 96, h, 4, jitter(C.STONE_D, 4), "Cobblestone", { collide = true, name = "SouthWall" })
	add("Walls", -47.9, 0.9, 128, 0.2, 1.8, 96, C.STONE_D, "Slate", { name = "Base" })
	add("Walls", 47.9, 0.9, 128, 0.2, 1.8, 96, C.STONE_D, "Slate", { name = "Base" })
	add("Walls", 0, 0.9, 175.9, 96, 1.8, 0.2, C.STONE_D, "Slate", { name = "Base" })
	add("Walls", -50, h + 0.4, 130, 4.6, 0.8, 100, C.STONE, "Slate", { name = "Coping" })
	add("Walls", 50, h + 0.4, 130, 4.6, 0.8, 100, C.STONE, "Slate", { name = "Coping" })
	add("Walls", 0, h + 0.4, 178, 104.6, 0.8, 4.6, C.STONE, "Slate", { name = "Coping" })
	-- ivy on the walls
	local r = G.rng
	for i = 1, 8 do
		local side = i % 3
		local u = r.u(-36, 36)
		local hh = r.u(5, 11)
		if side == 0 then
			add("Walls", -47.85, hh / 2, 128 + u, 0.15, hh, r.u(3, 6), jitter(C.IVY, 8), "Grass", { name = "Ivy" })
		elseif side == 1 then
			add("Walls", 47.85, hh / 2, 128 + u, 0.15, hh, r.u(3, 6), jitter(C.IVY, 8), "Grass", { name = "Ivy" })
		else
			add("Walls", u, hh / 2, 175.85, r.u(3, 6), hh, 0.15, jitter(C.IVY, 8), "Grass", { name = "Ivy" })
		end
	end
	model("TownGate")
	add("Gate", 0, -0.25, 78, 12, 0.5, 4.2, jitter(C.STONE, 4), "Slate", { collide = true, name = "Sill" })
	add("Gate", 0, 15, 80.25, 11, 2.2, 0.3, C.TIMBER, "WoodPlanks", {
		name = "TownSign",
		gui = { face = "Back", lines = { "EMBERFORD" }, color = C.SIGN_TEXT },
	})
	model(nil)
end

---------------------------------------------------------------------------- buildings

-- Face geometry: the outward normal of the door side and the axis along it.
local FACES = {
	E = { nx = 1, nz = 0, gui = "Right" },
	W = { nx = -1, nz = 0, gui = "Left" },
	N = { nx = 0, nz = -1, gui = "Front" },
	S = { nx = 0, nz = 1, gui = "Back" },
}

local function building(b)
	model(b.id, { Building = true })
	local f = FACES[b.door]
	local alongX = f.nz ~= 0 -- the door face runs along x
	-- a point on a face: `along` the face, `out` past it, at height y
	local function onFace(nx: number, nz: number, along: number, out: number): (number, number)
		local hn = if nx ~= 0 then b.w / 2 else b.d / 2
		local x = b.x + nx * (hn + out) + (if nx == 0 then along else 0)
		local z = b.z + nz * (hn + out) + (if nz == 0 then along else 0)
		return x, z
	end
	local function slab(nx: number, th: number, width: number, height: number): (number, number, number)
		if nx ~= 0 then
			return th, height, width
		end
		return width, height, th
	end
	local plaster = jitter(C.PLASTER, 6)
	add("Buildings", b.x, 0.5, b.z, b.w + 0.6, 1, b.d + 0.6, jitter(C.STONE, 5), "Cobblestone", { collide = true, name = "Plinth" })
	add("Buildings", b.x, 4, b.z, b.w, 6, b.d, plaster, "Plaster", { collide = true, name = "Ground" })
	add("Buildings", b.x, 7.25, b.z, b.w + 1, 0.5, b.d + 1, C.TIMBER, "WoodPlanks", { name = "Band" })
	add("Buildings", b.x, 9.5, b.z, b.w + 0.8, 5, b.d + 0.8, jitter(C.PLASTER_B, 6), "Plaster", { collide = true, name = "Upper" })
	for _, sx in { -1, 1 } do
		for _, sz in { -1, 1 } do
			add("Buildings", b.x + sx * (b.w / 2 + 0.45), 9.5, b.z + sz * (b.d / 2 + 0.45), 0.5, 5, 0.5, C.TIMBER, "WoodPlanks", { name = "Post" })
		end
	end
	-- two braces on the door face's upper floor
	for _, s in { -1, 1 } do
		local span = if alongX then b.w else b.d
		local x, z = onFace(f.nx, f.nz, s * span / 4, 0.45)
		local sx, sy, sz = slab(f.nx, 0.3, 0.4, 6)
		local rot = if f.nx ~= 0 then { s * 40, 0, 0 } else { 0, 0, s * 40 }
		add("Buildings", x, 9.5, z, sx, sy, sz, C.TIMBER, "WoodPlanks", { name = "Brace", rot = rot })
	end
	-- the roof: 45 degrees, ridge along the door face
	local roof = jitter(if b.id:sub(1, 5) == "House" then C.ROOF_B else C.ROOF, 6)
	local e = TownLayout.EAVE
	if alongX then
		local h = b.d / 2 + 0.6
		local L = h * sqrt(2) + 0.6
		add("Buildings", b.x, e + h / 2 + 0.2, b.z - h / 2, b.w + 1.6, 0.6, L, roof, "RoofShingles", { collide = true, name = "Roof", rot = { -45, 0, 0 } })
		add("Buildings", b.x, e + h / 2 + 0.2, b.z + h / 2, b.w + 1.6, 0.6, L, roof, "RoofShingles", { collide = true, name = "Roof", rot = { 45, 0, 0 } })
		for _, s in { -1, 1 } do
			local gx = b.x + s * (b.w / 2 + 0.1)
			add("Buildings", gx, e + h / 2, b.z - h / 2, 0.6, h, h, plaster, "Plaster", { shape = "Wedge", collide = true, name = "Gable", rot = { 0, 0, 0 } })
			add("Buildings", gx, e + h / 2, b.z + h / 2, 0.6, h, h, plaster, "Plaster", { shape = "Wedge", collide = true, name = "Gable", rot = { 0, 180, 0 } })
		end
		add("Buildings", b.x + b.w / 4, e + (h + 1.5) / 2, b.z + h / 2, 1.6, h + 1.5, 1.6, jitter(C.STONE_D, 5), "Brick", { collide = true, name = "Chimney" })
	else
		local h = b.w / 2 + 0.6
		local L = h * sqrt(2) + 0.6
		add("Buildings", b.x - h / 2, e + h / 2 + 0.2, b.z, L, 0.6, b.d + 1.6, roof, "RoofShingles", { collide = true, name = "Roof", rot = { 0, 0, 45 } })
		add("Buildings", b.x + h / 2, e + h / 2 + 0.2, b.z, L, 0.6, b.d + 1.6, roof, "RoofShingles", { collide = true, name = "Roof", rot = { 0, 0, -45 } })
		for _, s in { -1, 1 } do
			local gz = b.z + s * (b.d / 2 + 0.1)
			add("Buildings", b.x - h / 2, e + h / 2, gz, 0.6, h, h, plaster, "Plaster", { shape = "Wedge", collide = true, name = "Gable", rot = { 0, 90, 0 } })
			add("Buildings", b.x + h / 2, e + h / 2, gz, 0.6, h, h, plaster, "Plaster", { shape = "Wedge", collide = true, name = "Gable", rot = { 0, -90, 0 } })
		end
		add("Buildings", b.x - h / 2, e + (h + 1.5) / 2, b.z + b.d / 4, 1.6, h + 1.5, 1.6, jitter(C.STONE_D, 5), "Brick", { collide = true, name = "Chimney" })
	end
	-- the door, its step, and the windows
	do
		local x, z = onFace(f.nx, f.nz, 0, 0.15)
		local sx, sy, sz = slab(f.nx, 0.3, 3, 5.4)
		add("Buildings", x, 3.7, z, sx, sy, sz, C.DOOR, "Wood", { name = "Door" })
		x, z = onFace(f.nx, f.nz, 0, 0.6)
		sx, sy, sz = slab(f.nx, 1.2, 3.6, 0.5)
		add("Buildings", x, 0.25, z, sx, sy, sz, jitter(C.STONE, 5), "Slate", { collide = true, name = "Step" })
	end
	local span = if alongX then b.w else b.d
	for _, s in { -1, 1 } do
		for _, y in { 4.2, 9.6 } do
			local x, z = onFace(f.nx, f.nz, s * span / 4, if y > 7 then 0.45 else 0.05)
			local sx, sy, sz = slab(f.nx, 0.2, 2, 2.2)
			add("Buildings", x, y, z, sx, sy, sz, C.WINDOW, "Neon", { name = "Window", transparency = 0.35 })
		end
	end
	-- one window on each side of the upper floor
	for _, s in { -1, 1 } do
		local nx, nz = if alongX then s else 0, if alongX then 0 else s
		local x, z = onFace(nx, nz, 0, 0.45)
		local sx, sy, sz = slab(nx, 0.2, 2, 2.2)
		add("Buildings", x, 9.6, z, sx, sy, sz, C.WINDOW, "Neon", { name = "Window", transparency = 0.35 })
	end
	if b.sign then
		local x, z = onFace(f.nx, f.nz, 0, 0.5)
		local sx, sy, sz = slab(f.nx, 0.2, 4.6, 1.4)
		add("Buildings", x, 8.6, z, sx, sy, sz, C.TIMBER, "WoodPlanks", {
			name = "Sign",
			gui = { face = f.gui, lines = b.sign, color = C.SIGN_TEXT },
		})
	end
	model(nil)
end

---------------------------------------------------------------------------- plaza, market, lamps, trees

local function buildPlaza()
	local p = TownLayout.PLAZA
	model("Fountain")
	add("Plaza", p.x, 0.8, p.z, 1.6, 12, 12, jitter(C.STONE, 4), "Granite", { shape = "Cylinder", collide = true, name = "Basin", rot = V })
	add("Plaza", p.x, 1.45, p.z, 0.2, 10.8, 10.8, C.WATER, "Glass", { shape = "Cylinder", name = "Water", rot = V, transparency = 0.25 })
	add("Plaza", p.x, 2.6, p.z, 3.2, 1.6, 1.6, jitter(C.STONE, 4), "Granite", { shape = "Cylinder", collide = true, name = "Column", rot = V })
	add("Plaza", p.x, 4.3, p.z, 0.6, 5, 5, jitter(C.STONE, 4), "Granite", { shape = "Cylinder", collide = true, name = "Bowl", rot = V })
	add("Plaza", p.x, 4.65, p.z, 0.15, 4.4, 4.4, C.WATER, "Glass", { shape = "Cylinder", name = "BowlWater", rot = V, transparency = 0.25 })
	add("Plaza", p.x, 5.1, p.z, 1, 1, 1, C.WATER, "Glass", { shape = "Ball", name = "Spout", transparency = 0.3 })
	model(nil)
	for i, s in TownLayout.SPAWNS do
		add("Spawns", s[1], 0.2, s[2], 4, 0.4, 4, C.PAD, "Slate", { shape = "Spawn", collide = true, name = "TownSpawn" .. i })
	end
end

local function buildMarket()
	-- Mira's stall, in front of the shop's east face (x = -27)
	model("Stall")
	add("Market", -22.5, 1.7, 124, 1.2, 3.4, 8, jitter(C.WOOD, 5), "WoodPlanks", { collide = true, name = "Counter" })
	add("Market", -22.5, 3.5, 124, 1.6, 0.2, 8.4, C.TIMBER, "WoodPlanks", { name = "CounterTop" })
	for _, x in { -21.9, -26.4 } do
		for _, z in { 119.8, 128.2 } do
			add("Market", x, 3.8, z, 0.3, 7.6, 0.3, C.TIMBER, "WoodPlanks", { name = "StallPost" })
		end
	end
	add("Market", -24.15, 7.7, 124, 5.6, 0.2, 9.2, C.CLOTH_RED, "Fabric", { name = "Awning" })
	add("Market", -21.3, 7.3, 124, 0.15, 0.8, 9.2, C.CLOTH_CREAM, "Fabric", { name = "AwningTrim" })
	for i, z in { 121.5, 122.5, 123.5 } do
		add("Market", -22.5, 3.9, z, 0.5, 0.6, 0.5, C.POTION, "Neon", { shape = "Ball", name = "PotionDisplay" .. i, transparency = 0.15 })
	end
	add("Market", -22.5, 3.75, 126.5, 0.25, 0.15, 3.2, { 180, 184, 190 }, "Metal", { name = "SwordDisplay" })
	model(nil)
	-- a table and two benches by the inn
	model("InnTable")
	add("Market", 21.5, 1.2, 116, 0.8, 2.4, 0.8, C.TIMBER, "WoodPlanks", { collide = true, name = "TableLeg" })
	add("Market", 21.5, 2.55, 116, 2.4, 0.3, 4, jitter(C.WOOD, 5), "WoodPlanks", { collide = true, name = "TableTop" })
	for _, dx in { -1.9, 1.9 } do
		add("Market", 21.5 + dx, 0.6, 116, 0.6, 1.2, 0.6, C.TIMBER, "WoodPlanks", { collide = true, name = "BenchLeg" })
		add("Market", 21.5 + dx, 1.35, 116, 0.9, 0.3, 3.8, jitter(C.WOOD, 5), "WoodPlanks", { collide = true, name = "Bench" })
	end
	model(nil)
end

-- Garrick's yard on the forge's west side (the door faces the road at x = 25)
local function buildForge()
	model("ForgeYard")
	-- the forge: a brick hearth with glowing coals and a hood
	add("Forge", 21.5, 1.4, 90.5, 3.2, 2.8, 2.6, jitter(C.STONE_D, 5), "Brick", { collide = true, name = "Hearth" })
	add("Forge", 21.5, 2.85, 90.5, 2.4, 0.15, 1.8, C.EMBER, "Neon", { name = "Coals", transparency = 0.1 })
	add("Forge", 21.5, 4.4, 90.5, 2.8, 0.4, 2.2, C.IRON, "Metal", { name = "Hood" })
	add("Forge", 22.6, 3.6, 90.5, 0.3, 1.6, 0.3, C.IRON, "Metal", { name = "HoodPost" })
	-- the anvil on a stump
	add("Forge", 20.5, 0.6, 96, 1.2, 1.2, 1.2, jitter(C.WOOD, 5), "Wood", { shape = "Cylinder", collide = true, name = "Stump", rot = V })
	add("Forge", 20.5, 1.45, 96, 0.9, 0.5, 1.8, C.IRON, "Metal", { collide = true, name = "Anvil" })
	add("Forge", 20.5, 1.85, 96, 0.8, 0.3, 2.4, C.IRON, "Metal", { collide = true, name = "AnvilFace" })
	add("Forge", 20.5, 2.05, 95.4, 0.2, 0.2, 0.9, { 112, 76, 46 }, "Wood", { name = "Hammer" })
	-- a weapon rack with a dagger and an axe on show
	add("Forge", 23.4, 1.6, 104.5, 0.3, 3.2, 0.3, C.TIMBER, "WoodPlanks", { collide = true, name = "RackPost" })
	add("Forge", 23.4, 1.6, 100.5 + 6.5, 0.3, 3.2, 0.3, C.TIMBER, "WoodPlanks", { collide = true, name = "RackPost" })
	add("Forge", 23.4, 2.9, 105.75, 0.3, 0.25, 2.8, C.TIMBER, "WoodPlanks", { name = "RackBar" })
	add("Forge", 23.2, 2.1, 105.2, 0.12, 1.6, 0.3, { 180, 184, 190 }, "Metal", { name = "DaggerDisplay" })
	add("Forge", 23.2, 1.7, 106.3, 0.12, 2.6, 0.18, { 112, 76, 46 }, "Wood", { name = "AxeHaft" })
	add("Forge", 23.2, 2.7, 106.3, 0.14, 0.7, 1.1, { 180, 184, 190 }, "Metal", { name = "AxeHead" })
	model(nil)
end

local function buildLamps()
	for i, l in TownLayout.LAMPS do
		model("Lamp" .. i)
		local x, z, ax, az = l[1], l[2], l[3], l[4]
		local a = TownLayout.LAMP_ARM
		add("Lamps", x, 0.5, z, 1.2, 1, 1.2, jitter(C.STONE, 4), "Granite", { collide = true, name = "LampBase" })
		add("Lamps", x, 5.25, z, 8.5, 0.45, 0.45, C.IRON, "Metal", { shape = "Cylinder", collide = true, name = "Pole", rot = V })
		add("Lamps", x + ax * a / 2, 9.6, z + az * a / 2, if ax ~= 0 then a else 0.25, 0.25, if az ~= 0 then a else 0.25, C.IRON, "Metal", { name = "Arm" })
		add("Lamps", x + ax * a, 9.7, z + az * a, 1.1, 0.2, 1.1, C.IRON, "Metal", { name = "Cap" })
		add("Lamps", x + ax * a, TownLayout.LAMP_Y, z + az * a, 0.8, 1.0, 0.8, C.LAMP, "Neon", { name = "Lantern", transparency = 0.2 })
	end
	model(nil)
end

local function buildTrees()
	local r = G.rng
	for i, t in TownLayout.TREES do
		model("Tree" .. i)
		local x, z = t[1], t[2]
		add("Trees", x, 4.5, z, 9, 1.2, 1.2, jitter(C.WOOD, 6), "Wood", { shape = "Cylinder", collide = true, name = "Trunk", rot = V })
		add("Trees", x, 10, z, 6.5, 6.5, 6.5, jitter(C.LEAF, 8), "Grass", { shape = "Ball", name = "Leaves" })
		add("Trees", x + r.u(-1.6, 1.6), 12.4, z + r.u(-1.6, 1.6), 4.6, 4.6, 4.6, jitter(C.LEAF_B, 8), "Grass", { shape = "Ball", name = "Leaves" })
		add("Trees", x + r.u(-2, 2), 8.6, z + r.u(-2, 2), 4.2, 4.2, 4.2, jitter(C.LEAF, 8), "Grass", { shape = "Ball", name = "Leaves" })
	end
	model(nil)
end

---------------------------------------------------------------------------- townsfolk part tables

-- An NPC rig in local studs: the feet are at y 0 and it faces -Z. `joint` says what each part hangs from:
-- "root", "waist" (the Torso, on the Waist motor), "torso", "neck" (the Head, on the Neck motor) or "head".
TownLayout.NPC_ROOT = { size = { 2.2, 7, 1.2 }, y = 3.5 }
TownLayout.WAIST_Y = 2.8
TownLayout.NECK_Y = 5.4
function TownLayout.npcParts(n: any): { any }
	local L = n.look
	local parts = {}
	local function p(name: string, shape: string, sx: number, sy: number, sz: number, x: number, y: number, z: number, col, mat: string, joint: string)
		local rot = if shape == "Cyl" then { 0, 0, 90 } else { 0, 0, 0 } -- cylinders stand upright
		table.insert(parts, { name = name, shape = shape, size = { sx, sy, sz }, offset = { x, y, z }, rot = rot, color = col, material = mat, joint = joint })
	end
	local boots = { 52, 40, 32 }
	p("LeftLeg", "Box", 0.95, 2.8, 1, -0.5, 1.4, 0, L.pants, "Fabric", "root")
	p("RightLeg", "Box", 0.95, 2.8, 1, 0.5, 1.4, 0, L.pants, "Fabric", "root")
	p("LeftBoot", "Box", 1.05, 0.7, 1.2, -0.5, 0.35, -0.1, boots, "Leather", "root")
	p("RightBoot", "Box", 1.05, 0.7, 1.2, 0.5, 0.35, -0.1, boots, "Leather", "root")
	p("Torso", "Box", 2.2, 2.6, 1.15, 0, 4.1, 0, L.shirt, "Fabric", "waist")
	p("Belt", "Box", 2.3, 0.35, 1.25, 0, 2.95, 0, { 60, 42, 28 }, "Leather", "torso")
	p("LeftArm", "Box", 0.85, 2.5, 0.9, -1.55, 4.05, 0, L.shirt, "Fabric", "torso")
	p("RightArm", "Box", 0.85, 2.5, 0.9, 1.55, 4.05, 0, L.shirt, "Fabric", "torso")
	p("LeftHand", "Ball", 0.75, 0.75, 0.75, -1.55, 2.65, 0, L.skin, "SmoothPlastic", "torso")
	p("RightHand", "Ball", 0.75, 0.75, 0.75, 1.55, 2.65, 0, L.skin, "SmoothPlastic", "torso")
	p("Head", "Box", 1.35, 1.45, 1.3, 0, 6.15, 0, L.skin, "SmoothPlastic", "neck")
	p("LeftEye", "Box", 0.18, 0.22, 0.05, -0.3, 6.3, -0.66, { 30, 26, 24 }, "SmoothPlastic", "head")
	p("RightEye", "Box", 0.18, 0.22, 0.05, 0.3, 6.3, -0.66, { 30, 26, 24 }, "SmoothPlastic", "head")
	if n.extras == "Mira" then
		p("Apron", "Box", 1.9, 2.4, 0.12, 0, 3.6, -0.64, C.CLOTH_CREAM, "Fabric", "torso")
		p("Scarf", "Box", 1.45, 0.5, 1.4, 0, 6.95, 0.02, C.CLOTH_RED, "Fabric", "head")
		p("Hair", "Box", 1.4, 1.1, 0.3, 0, 6.3, 0.62, { 70, 40, 30 }, "Fabric", "head")
	elseif n.extras == "Bram" then
		p("Apron", "Box", 1.9, 2.2, 0.12, 0, 3.5, -0.64, { 232, 226, 210 }, "Fabric", "torso")
		p("HairBand", "Box", 1.4, 0.35, 1.35, 0, 6.75, 0.05, { 92, 60, 40 }, "Fabric", "head")
		p("Moustache", "Box", 0.9, 0.18, 0.1, 0, 5.85, -0.67, { 92, 60, 40 }, "Fabric", "head")
		p("Mug", "Cyl", 0.6, 0.5, 0.5, 1.55, 2.2, -0.45, { 150, 120, 84 }, "Wood", "torso")
	elseif n.extras == "Oswin" then
		p("Robe", "Box", 2.3, 2.6, 1.3, 0, 1.5, 0, L.pants, "Fabric", "root")
		p("Beard", "Box", 1.0, 1.1, 0.3, 0, 5.6, -0.6, { 230, 226, 216 }, "Fabric", "head")
		p("Hair", "Box", 1.45, 0.45, 1.4, 0, 6.95, 0, { 230, 226, 216 }, "Fabric", "head")
		p("Staff", "Cyl", 6.5, 0.25, 0.25, 1.95, 3.25, -0.4, C.WOOD, "Wood", "root")
		p("StaffTop", "Ball", 0.55, 0.55, 0.55, 1.95, 6.6, -0.4, { 255, 190, 90 }, "Neon", "root")
	elseif n.extras == "Garrick" then
		p("Apron", "Box", 1.95, 2.6, 0.14, 0, 3.4, -0.64, { 70, 48, 32 }, "Leather", "torso")
		p("Beard", "Box", 1.1, 0.7, 0.3, 0, 5.75, -0.6, { 60, 36, 24 }, "Fabric", "head")
		p("Bandana", "Box", 1.45, 0.35, 1.4, 0, 6.85, 0.02, { 60, 60, 66 }, "Fabric", "head")
		p("Glove", "Box", 0.85, 0.6, 0.9, -1.55, 2.95, 0, { 52, 40, 32 }, "Leather", "torso")
		p("Hammer", "Cyl", 1.8, 0.2, 0.2, 1.55, 2.0, -0.4, C.WOOD, "Wood", "torso")
		p("HammerHead", "Box", 0.5, 0.45, 0.8, 1.55, 1.15, -0.4, C.IRON, "Metal", "torso")
	elseif n.extras == "Hale" then
		p("Helmet", "Box", 1.5, 0.7, 1.45, 0, 7.0, 0, C.IRON, "Metal", "head")
		p("Tabard", "Box", 1.6, 2.4, 0.1, 0, 3.9, -0.62, C.CLOTH_RED, "Fabric", "torso")
		p("LeftPauldron", "Box", 1.0, 0.4, 1.1, -1.5, 5.35, 0, C.IRON, "Metal", "torso")
		p("RightPauldron", "Box", 1.0, 0.4, 1.1, 1.5, 5.35, 0, C.IRON, "Metal", "torso")
		p("SpearShaft", "Cyl", 8, 0.22, 0.22, -1.95, 4, -0.3, C.WOOD, "Wood", "root")
		p("SpearHead", "Box", 0.3, 0.9, 0.1, -1.95, 8.45, -0.3, { 180, 184, 190 }, "Metal", "root")
	end
	return parts
end

---------------------------------------------------------------------------- generate

function TownLayout.generate(seed: number?)
	G = { rng = newRng(seed or TownLayout.SEED), parts = {}, models = {}, model = nil }
	buildWalls()
	for _, b in TownLayout.BUILDINGS do
		building(b)
	end
	buildPlaza()
	buildMarket()
	buildForge()
	buildLamps()
	buildTrees()
	local out = { parts = G.parts, models = G.models, terrain = TownLayout.TERRAIN }
	G = nil
	return out
end

-- Footprint rectangles of the buildings (plinth), for clearance checks.
function TownLayout.footprints(): { any }
	local out = {}
	for _, b in TownLayout.BUILDINGS do
		table.insert(out, { id = b.id, x1 = b.x - b.w / 2 - 0.3, x2 = b.x + b.w / 2 + 0.3, z1 = b.z - b.d / 2 - 0.3, z2 = b.z + b.d / 2 + 0.3 })
	end
	return out
end

return TownLayout
