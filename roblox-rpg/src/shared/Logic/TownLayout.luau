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

local floor = math.floor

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

---------------------------------------------------------------------------- palette (low-poly 1.1)

local Palette = if script then require(script.Parent.Palette) else (require :: any)("./Palette")
local Shapes = if script then require(script.Parent.Shapes) else (require :: any)("./Shapes")
local C = Palette.C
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
	{ material = "Pavement", cx = 0, cy = -2, cz = 92, sx = 16, sy = 4, sz = 24 },
	{ material = "Pavement", cx = 0, cy = -2, cz = 124, sx = 40, sy = 4, sz = 40 },
	{ material = "Pavement", cx = -24, cy = -2, cz = 124, sx = 8, sy = 4, sz = 16 },
	{ material = "Pavement", cx = 24, cy = -2, cz = 124, sx = 8, sy = 4, sz = 16 },
	{ material = "Pavement", cx = 0, cy = -2, cz = 148, sx = 8, sy = 4, sz = 8 },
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
		look = {
			skin = C.SKIN_LIGHT, shirt = C.SLATE_BLUE, pants = C.WOOD_DARK, shoes = C.WOOD_DARK,
			hair = { style = "bun", color = C.HAIR_BROWN }, accent = C.CLOTH_RED, apron = C.CLOTH_CREAM,
			extras = { "apron", "scarf", "basket" },
		},
		idle = "wipe",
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
		look = {
			skin = C.SKIN_MID, shirt = C.CLOTH_RED, pants = C.INK, shoes = C.INK,
			hair = { style = "short", color = C.WOOD_DARK }, accent = C.IRON, apron = C.WOOD,
			build = 1.12, extras = { "apron", "beard", "bandana", "glove", "hammer" },
		},
		idle = "hammer",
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
		look = {
			skin = C.SKIN_MID, shirt = C.SAND, pants = C.WOOD_DARK, shoes = C.WOOD_DARK,
			hair = { style = "short", color = C.HAIR_BROWN }, apron = C.CLOTH_CREAM,
			build = 1.06, extras = { "apron", "moustache", "mug" },
		},
		idle = "polish",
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
		look = {
			skin = C.SKIN_LIGHT, shirt = C.SLATE_BLUE, pants = C.SLATE_BLUE, shoes = C.WOOD_DARK,
			hair = { style = "long", color = C.SNOW }, accent = C.GOLD,
			extras = { "robe", "longbeard", "staff" },
		},
		idle = "lean",
		lines = {
			"Emberford stands because the old Training Yard holds.",
			"Bandits have dug into its pits, just through the north gate.",
			"Beyond the yard's far gate lies Thornwood. Bandit camps line its road, and the Warden holds the ruins at the end.",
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
		look = {
			skin = C.SKIN_DARK, shirt = C.STONE, pants = C.INK, shoes = C.INK,
			hair = { style = "short", color = C.INK }, accent = C.CLOTH_RED, metal = C.STEEL,
			build = 1.1, extras = { "helmet", "pauldrons", "tabard", "belt", "spear" },
		},
		idle = "guard",
		lines = {
			"Off to the yard? Mind yourself.",
			"Grunts glow red before they slam. Step out of the red circle.",
			"Archers show a red line before they shoot. Move sideways when the tip flashes.",
			"The paved square just inside the gate is safe. They won't follow you there.",
			"In Thornwood, Brutes only stagger on your third hit. And if the Warden's ring glows, run out of it.",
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

type Opt = {
	shape: string?,
	collide: boolean?,
	query: boolean?,
	transparency: number?,
	name: string?,
	gui: any?,
	shadow: boolean?,
	rot: { number }?,
	neon: boolean?,
}

-- One part in palette colour `col`: SmoothPlastic, or Neon with opt.neon. Shadows by the rule in Shapes.
local function add(cat: string, x: number, y: number, z: number, sx: number, sy: number, sz: number, col: { number }, o: Opt?)
	local opt: Opt = o or {}
	local collide = if opt.collide == nil then false else opt.collide
	local rot = opt.rot or { 0, 0, 0 }
	local mat = if opt.neon then "Neon" else "SmoothPlastic"
	local p = {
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
		query = if opt.query == nil then collide else opt.query,
		shadow = Shapes.castShadow(sx, sy, sz, Shapes.matrix(rot[1], rot[2], rot[3]), mat, opt.transparency, opt.shadow),
		transparency = opt.transparency,
		gui = opt.gui,
	}
	table.insert(G.parts, p)
	return p
end

-- A compound shape (Shapes.cone, tent, hex) with its origin at (x, y, z), turned `yaw` degrees about Y.
local function addPieces(cat: string, x: number, y: number, z: number, yaw: number, pieces: { any }, col: { number }, shape: string, o: Opt?)
	local c, s = math.cos(math.rad(yaw)), math.sin(math.rad(yaw))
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

---------------------------------------------------------------------------- walls and gate

local function buildWalls()
	model("TownWalls")
	local h = TownLayout.WALL_HEIGHT
	add("Walls", -50, h / 2, 130, 4, h, 100, C.STONE, { collide = true, name = "WestWall" })
	add("Walls", 50, h / 2, 130, 4, h, 100, C.STONE, { collide = true, name = "EastWall" })
	add("Walls", 0, h / 2, 178, 96, h, 4, C.STONE, { collide = true, name = "SouthWall" })
	add("Walls", -50, h + 0.4, 130, 4.6, 0.8, 100, C.STONE_LIGHT, { name = "Coping" })
	add("Walls", 50, h + 0.4, 130, 4.6, 0.8, 100, C.STONE_LIGHT, { name = "Coping" })
	add("Walls", 0, h + 0.4, 178, 104.6, 0.8, 4.6, C.STONE_LIGHT, { name = "Coping" })
	model("TownGate")
	add("Gate", 0, -0.25, 78, 12, 0.5, 4.2, C.STONE_LIGHT, { collide = true, name = "Sill" })
	add("Gate", 0, 15, 80.25, 11, 2.2, 0.3, C.WOOD_LIGHT, {
		name = "TownSign",
		gui = { face = "Back", lines = { "EMBERFORD" }, color = C.INK },
	})
	model(nil)
end

---------------------------------------------------------------------------- buildings (low-poly 2.6)

-- Face geometry: the outward normal of the door side and the side its sign text faces.
local FACES = {
	E = { nx = 1, nz = 0, gui = "Right" },
	W = { nx = -1, nz = 0, gui = "Left" },
	N = { nx = 0, nz = -1, gui = "Front" },
	S = { nx = 0, nz = 1, gui = "Back" },
}

-- Roof colour: slate blue for the Hall and the houses, red for the Shop, the Inn and the Forge.
local function roofColor(b): { number }
	if b.id == "Hall" or b.id:sub(1, 5) == "House" then
		return C.SLATE_BLUE
	end
	return C.ROOF_RED
end

local function building(b)
	model(b.id, { Building = true })
	local f = FACES[b.door]
	local alongX = f.nz ~= 0 -- the door face (and the ridge) runs along x
	-- The building's own axes (low-poly 2.6): u along the door face, v away from it (the door is at -v).
	local W = if alongX then b.w else b.d
	local D = if alongX then b.d else b.w
	local function at(u: number, v: number): (number, number)
		if alongX then
			return b.x + u, b.z - f.nz * v
		end
		return b.x - f.nx * v, b.z + u
	end
	local function size(su: number, sy: number, sv: number): (number, number, number)
		if alongX then
			return su, sy, sv
		end
		return sv, sy, su
	end
	local function block(u: number, y: number, v: number, su: number, sy: number, sv: number, col: { number }, o: Opt)
		local x, z = at(u, v)
		local sx, sy2, sz = size(su, sy, sv)
		return add("Buildings", x, y, z, sx, sy2, sz, col, o)
	end
	local hr = D / 2 + 0.3 -- the roof's half-span and its height
	local L = hr * 1.414 + 0.8
	local e = TownLayout.EAVE

	block(0, 0.5, 0, W + 0.6, 1, D + 0.6, C.STONE_DARK, { collide = true, name = "Plinth" })
	block(0, 4, 0, W, 6, D, C.PLASTER, { collide = true, name = "Ground" })
	block(0, 7.3, 0, W + 0.8, 0.6, D + 0.8, C.WOOD_DARK, { name = "Band" })
	block(0, 9.8, 0, W + 0.6, 4.4, D + 0.6, C.PLASTER, { collide = true, name = "Upper" })
	-- the gable: a TENT filling the roof, its ridge along u; and two roof slabs at 45 degrees
	addPieces("Buildings", b.x, e, b.z, if alongX then 0 else 90, Shapes.tent(W + 0.6, hr, 2 * hr), C.PLASTER, "Wedge",
		{ collide = true, name = "Gable" })
	local roof = roofColor(b)
	for _, s in { -1, 1 } do
		if alongX then
			add("Buildings", b.x, e + hr / 2 + 0.2, b.z + s * hr / 2, W + 1.6, 0.6, L, roof, { collide = true, name = "Roof", rot = { 45 * s, 0, 0 } })
		else
			add("Buildings", b.x + s * hr / 2, e + hr / 2 + 0.2, b.z, L, 0.6, W + 1.6, roof, { collide = true, name = "Roof", rot = { 0, 0, -45 * s } })
		end
	end
	block(W / 4, e + (hr + 2) / 2, hr / 2, 1.6, hr + 2, 1.6, C.STONE_DARK, { collide = true, name = "Chimney" })
	block(W / 4, e + hr + 2.25, hr / 2, 2.2, 0.5, 2.2, C.STONE_DARK, { name = "ChimneyCap" })
	-- the door, its step, and four glowing windows on the door face
	block(0, 3.7, -(D / 2 + 0.15), 3, 5.4, 0.3, C.WOOD_DARK, { name = "Door" })
	block(0, 0.25, -(D / 2 + 0.6), 3.6, 0.5, 1.2, C.STONE_LIGHT, { collide = true, name = "Step" })
	for _, s in { -1, 1 } do
		block(s * W / 4, 4.2, -(D / 2 + 0.05), 2, 2.2, 0.2, C.FIRE, { neon = true, transparency = 0.3, name = "Window" })
		block(s * W / 4, 9.8, -(D / 2 + 0.35), 2, 2.2, 0.2, C.FIRE, { neon = true, transparency = 0.3, name = "Window" })
	end
	if b.sign then
		block(0, 8.6, -(D / 2 + 0.5), 4.6, 1.4, 0.2, C.WOOD_LIGHT, {
			name = "Sign",
			gui = { face = f.gui, lines = b.sign, color = C.INK },
		})
	end
	model(nil)
end

---------------------------------------------------------------------------- plaza, market, lamps, trees

-- The well at the plaza's centre (low-poly 2.7).
local function buildPlaza()
	local p = TownLayout.PLAZA
	model("Well")
	addPieces("Plaza", p.x, 1.2, p.z, 0, Shapes.hex(3.4, 2.4), C.STONE, "Block", { collide = true, name = "Ring" })
	add("Plaza", p.x, 2.45, p.z, 3.6, 0.1, 3.6, C.WATER, { name = "Water", transparency = 0.15 })
	for _, s in { -1, 1 } do
		add("Plaza", p.x + s * 2.6, 4.9, p.z, 0.6, 5, 0.6, C.WOOD, { name = "WellPost" })
	end
	add("Plaza", p.x, 6.6, p.z, 5.8, 0.4, 0.4, C.WOOD, { name = "Crossbar" })
	addPieces("Plaza", p.x, 7.4, p.z, 0, Shapes.tent(6.8, 2.2, 4.8), C.ROOF_RED, "Wedge", { name = "WellRoof" })
	add("Plaza", p.x, 5.4, p.z, 0.9, 0.9, 0.9, C.WOOD_DARK, { name = "Bucket" })
	model(nil)
	for i, s in TownLayout.SPAWNS do
		add("Spawns", s[1], 0.2, s[2], 4, 0.4, 4, C.SAND, { shape = "Spawn", collide = true, name = "TownSpawn" .. i })
	end
end

-- Mira's stall (low-poly 2.8), in front of the shop's east face (x = -27), and the inn's table.
local function buildMarket()
	model("Stall")
	add("Market", -22.5, 1.7, 124, 1.2, 3.4, 8, C.WOOD, { collide = true, name = "Counter" })
	add("Market", -22.5, 3.5, 124, 1.6, 0.2, 8.4, C.WOOD_LIGHT, { name = "CounterTop" })
	for _, x in { -21.9, -26.4 } do
		for _, z in { 119.8, 128.2 } do
			add("Market", x, 3.8, z, 0.4, 7.6, 0.4, C.WOOD_DARK, { name = "StallPost" })
		end
	end
	for i, z in { 120.93, 124, 127.07 } do
		add("Market", -24.15, 7.7, z, 5.6, 0.2, 3.07, if i == 2 then C.CLOTH_CREAM else C.CLOTH_RED, { name = "Awning", rot = { 0, 0, -12 } })
	end
	add("Market", -22.5, 4.0, 122.5, 0.7, 0.7, 0.7, C.CLOTH_RED, { neon = true, name = "PotionDisplay", rot = Shapes.GEM })
	add("Market", -22.5, 3.68, 126.5, 0.25, 0.15, 3.2, C.STEEL, { name = "SwordDisplay" })
	model(nil)
	model("InnTable")
	add("Market", 21.5, 2.55, 116, 2.4, 0.3, 4, C.WOOD_LIGHT, { collide = true, name = "TableTop" })
	add("Market", 21.5, 1.2, 116, 0.8, 2.4, 0.8, C.WOOD_DARK, { collide = true, name = "TableLeg" })
	for _, x in { 19.6, 23.4 } do
		add("Market", x, 0.75, 116, 0.9, 1.5, 3.8, C.WOOD, { collide = true, name = "Bench" })
	end
	model(nil)
end

-- Garrick's yard on the forge's west side (the door faces the road at x = 25)
local function buildForge()
	model("ForgeYard")
	-- the forge: a stone hearth with glowing coals and an iron hood
	add("Forge", 21.5, 1.4, 90.5, 3.2, 2.8, 2.6, C.STONE_DARK, { collide = true, name = "Hearth" })
	add("Forge", 21.5, 2.85, 90.5, 2.4, 0.15, 1.8, C.EMBER, { neon = true, name = "Coals", transparency = 0.1 })
	addPieces("Forge", 21.5, 4.2, 90.5, 0, Shapes.tent(2.8, 1.2, 2.2), C.IRON, "Wedge", { name = "Hood" })
	add("Forge", 22.6, 3.5, 90.5, 0.3, 1.4, 0.3, C.IRON, { name = "HoodPost" })
	-- the anvil on a stump
	add("Forge", 20.5, 0.6, 96, 1.2, 1.2, 1.2, C.WOOD, { collide = true, name = "Stump", rot = { 0, 45, 0 } })
	add("Forge", 20.5, 1.45, 96, 0.9, 0.5, 1.8, C.IRON, { collide = true, name = "Anvil" })
	add("Forge", 20.5, 1.85, 96, 0.8, 0.3, 2.4, C.IRON, { collide = true, name = "AnvilFace" })
	-- a weapon rack with a dagger and an axe on show
	add("Forge", 23.4, 1.6, 104.5, 0.3, 3.2, 0.3, C.WOOD_DARK, { collide = true, name = "RackPost" })
	add("Forge", 23.4, 1.6, 107, 0.3, 3.2, 0.3, C.WOOD_DARK, { collide = true, name = "RackPost" })
	add("Forge", 23.4, 2.9, 105.75, 0.3, 0.25, 2.8, C.WOOD_DARK, { name = "RackBar" })
	add("Forge", 23.2, 2.1, 105.2, 0.12, 1.6, 0.3, C.STEEL, { name = "DaggerDisplay" })
	add("Forge", 23.2, 1.7, 106.3, 0.12, 2.6, 0.18, C.WOOD, { name = "AxeHaft" })
	add("Forge", 23.2, 2.7, 106.3, 0.14, 0.7, 1.1, C.STEEL, { name = "AxeHead" })
	model(nil)
end

-- Lamp posts (low-poly 2.4): the lantern hangs toward (ax, az) from the pole.
local function buildLamps()
	for i, l in TownLayout.LAMPS do
		model("Lamp" .. i)
		local x, z, ax, az = l[1], l[2], l[3], l[4]
		local a = TownLayout.LAMP_ARM
		add("Lamps", x, 4.9, z, 0.6, 9.8, 0.6, C.IRON, { collide = true, name = "Pole" })
		add("Lamps", x + ax * 0.7, 9.6, z + az * 0.7, if ax ~= 0 then 1.6 else 0.3, 0.3, if az ~= 0 then 1.6 else 0.3, C.IRON, { name = "Arm" })
		add("Lamps", x + ax * a, TownLayout.LAMP_Y, z + az * a, 0.9, 1.1, 0.9, C.FIRE, { neon = true, name = "Lantern", transparency = 0.1 })
		add("Lamps", x + ax * a, 9.6, z + az * a, 1.3, 0.3, 1.3, C.IRON, { name = "Cap", rot = { 0, 45, 0 } })
	end
	model(nil)
end

-- Oaks (low-poly 2.1) at scale 1.1.
local function buildTrees()
	local s = 1.1
	for i, t in TownLayout.TREES do
		model("Tree" .. i)
		local x, z = t[1], t[2]
		add("Trees", x, 4.25 * s, z, 1.4 * s, 8.5 * s, 1.4 * s, C.WOOD, { collide = true, name = "Trunk", rot = { 0, 45, 0 } })
		add("Trees", x, 9.6 * s, z, 5 * s, 5 * s, 5 * s, C.LEAF, { name = "CrownLow", rot = Shapes.GEM })
		add("Trees", x + 1.2 * s, 13.6 * s, z - 0.8 * s, 3.4 * s, 3.4 * s, 3.4 * s, C.GRASS_MID, { name = "CrownTop", rot = Shapes.GEM })
	end
	model(nil)
end

---------------------------------------------------------------------------- props (low-poly 3.6)

TownLayout.PROPS = {
	bushes = { { -44, 112 }, { -44, 136 }, { 44, 112 }, { 44, 136 }, { -12, 172 }, { 12, 172 }, { -45, 86 }, { 45, 86 }, { -4, 172 }, { 4, 172 } },
	flowers = { { -40, 172 }, { -34, 172 }, { 34, 172 }, { 40, 172 }, { -16, 109 }, { 16, 109 }, { -16, 139 }, { 16, 139 } },
	barrels = { { 24, 136.5 }, { 26.6, 137.2 }, { 24.4, 139.4 } },
	crates = { { 27, 106.2 }, { 30.2, 106.6 }, { 28.6, 109.8 } },
	fences = { { -44, 168 }, { 28, 168 } }, -- west ends of two 2-segment runs along +x
}

local FLOWER_SETS = { { "CLOTH_RED", "GOLD" }, { "CLOTH_CREAM", "GOLD" }, { "CLOTH_RED", "CLOTH_CREAM" } }

local function buildProps()
	local r = G.rng
	local P = TownLayout.PROPS
	model(nil) -- loose parts in the Props folder (more than one model's 40)
	-- bushes (low-poly 2.3, b 3)
	for _, q in P.bushes do
		local b = 3
		add("Props", q[1], 0.3 * b, q[2], 1.4 * b, 0.9 * b, 1.2 * b, C.LEAF, { name = "Bush", rot = { 12, r.u(0, 360), 8 }, shadow = false })
	end
	-- flower patches
	for i, q in P.flowers do
		local set = FLOWER_SETS[(i - 1) % 3 + 1]
		local yaw = r.u(0, 360)
		local c, s = math.cos(math.rad(yaw)), math.sin(math.rad(yaw))
		local function off(dx: number, dz: number): (number, number)
			return q[1] + c * dx + s * dz, q[2] - s * dx + c * dz
		end
		add("Props", q[1], 0.15, q[2], 2.4, 0.5, 2.0, C.GRASS_MID, { name = "FlowerBase", rot = { 0, yaw, 0 }, shadow = false })
		local ax, az = off(-0.5, 0.2)
		add("Props", ax, 0.75, az, 0.9, 0.9, 0.9, C[set[1]], { name = "BloomA", rot = Shapes.GEM, shadow = false })
		local bx, bz = off(0.6, -0.3)
		add("Props", bx, 0.7, bz, 0.8, 0.8, 0.8, C[set[2]], { name = "BloomB", rot = Shapes.GEM, shadow = false })
	end
	-- barrels by the inn (low-poly 2.9)
	for _, q in P.barrels do
		for k, h in Shapes.hex(1.4, 3.2) do
			add("Props", q[1], 1.6, q[2], h.sx, h.sy, h.sz, C.WOOD, { collide = k == 1, name = "Barrel", rot = { 0, h.yaw, 0 } })
		end
	end
	-- crates by the forge, never stacked (PROP_TOP)
	for _, q in P.crates do
		add("Props", q[1], 1.5, q[2], 3, 3, 3, C.WOOD_LIGHT, { collide = true, name = "Crate" })
		add("Props", q[1], 2.4, q[2], 3.1, 0.5, 3.1, C.WOOD_DARK, { name = "CrateBand" })
	end
	-- garden fences (low-poly 2.5), two segments of 8 each
	for _, q in P.fences do
		for k = 0, 2 do
			add("Props", q[1] + 8 * k, 1.6, q[2], 0.5, 3.2, 0.5, C.WOOD, { collide = true, name = "FencePost" })
		end
		for k = 0, 1 do
			for _, y in { 1.1, 2.3 } do
				add("Props", q[1] + 8 * k + 4, y, q[2], 8, 0.35, 0.25, C.WOOD_LIGHT, { collide = true, name = "FenceRail" })
			end
		end
	end
	model(nil)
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
	buildProps()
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
