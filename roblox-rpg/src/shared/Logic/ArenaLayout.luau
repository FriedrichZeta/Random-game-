--!strict
-- The Training Yard (look notes section 1) as plain data. Pure: no Roblox APIs, so Lune
-- can test it; src/server/BuildArena.server.luau turns it into Instances.
--
-- features() is the layout the clearances and the server use (pits, pads, props, the safe
-- zone, torch lights). generate(seed) is every part: { cat, kind, model, name, shape,
-- size, pos, rot, color, material, collide, query, shadow, transparency, gui }. Colours are palette
-- colours (Palette.luau), materials SmoothPlastic or Neon (low-poly guide 1.2).
-- rot is in degrees for CFrame.Angles(rx, ry, rz). World origin is the courtyard centre,
-- the floor top is y 0, +Z is south (the safe zone).

local ArenaLayout = {}

ArenaLayout.SEED = 1507
ArenaLayout.PIT_RIM = 4.4 -- rim ring radius used for clearances (1.2)
ArenaLayout.INNER = 76 -- inner wall face

local floor, abs, min, max, sqrt = math.floor, math.abs, math.min, math.max, math.sqrt
local rad, deg, cos, sin, atan2 = math.rad, math.deg, math.cos, math.sin, math.atan2
local function hypot(a: number, b: number): number
	return sqrt(a * a + b * b)
end

---------------------------------------------------------------------------- palette (low-poly 1.1)

local Palette = if script then require(script.Parent.Palette) else (require :: any)("./Palette")
local Shapes = if script then require(script.Parent.Shapes) else (require :: any)("./Shapes")
local C = Palette.C
ArenaLayout.PALETTE = C

---------------------------------------------------------------------------- features (1.1)

local SAFE = { x1 = -20, x2 = 20, z1 = 52, z2 = 76 }

local PITS = { { 56, 24 }, { -56, 24 }, { 56, -56 }, { -56, -56 }, { 0, -64 }, { 64, 0 }, { -64, 0 } }
local PADS = { { -13, 62 }, { -5, 62 }, { 5, 62 }, { 13, 62 } }
local PILLARS = {
	{ 31.4, 13.0 }, { 13.0, 31.4 }, { -13.0, 31.4 }, { -31.4, 13.0 },
	{ -31.4, -13.0 }, { -13.0, -31.4 }, { 13.0, -31.4 }, { 31.4, -13.0 },
}
local BARRELS = { { -70, -32, 3 }, { 70, -32, 3 }, { -70, 34, 3 }, { 70, 34, 3 }, { -40, -70, 2 } }
local CRATES = { { 40, 40 }, { -40, 40 }, { 40, -40 }, { -40, -40 }, { 72, 14 }, { -72, -14 } }
local RACKS = { { -17, 73.5 }, { 17, 73.5 } }
local RUBBLE = { { -66, -70 }, { 66, -70 }, { -66, 70 }, { 66, 70 }, { -72, 46 }, { 72, -46 } }
local DUMMY = { -24, 44 }
local SIGN = { -9, 50 }

-- Torches sit at these offsets along every wall. Ruling: the look notes put the two
-- gate-side torches at +/-6, which is inside the gate pier (6.0 to 8.4); they move to +/-10.
local TORCH_U = { -40, -10, 10, 40 }
local BANNER_U = { -24, 24 }

-- Wall frames: origin on the inner face, local +X along the wall (u), local +Z into the
-- courtyard (v). yaw turns local axes into world axes.
local WALLS = {
	{ name = "North", ox = 0, oz = -76, yaw = 0 },
	{ name = "East", ox = 76, oz = 0, yaw = -90 },
	{ name = "South", ox = 0, oz = 76, yaw = 180 },
	{ name = "West", ox = -76, oz = 0, yaw = 90 },
}

local function wallPoint(w, u: number, y: number, v: number): (number, number, number)
	local a = rad(w.yaw)
	local c, s = cos(a), sin(a)
	-- Ry(a) applied to (u, y, v)
	return w.ox + c * u + s * v, y, w.oz - s * u + c * v
end

function ArenaLayout.features()
	local f = {
		safeZone = SAFE,
		pitRim = ArenaLayout.PIT_RIM,
		inner = ArenaLayout.INNER,
		pits = {},
		pads = {},
		props = {},
		roads = { { x1 = -4, x2 = 4, z1 = -76, z2 = 76 }, { x1 = -76, x2 = 76, z1 = -4, z2 = 4 } },
		torches = {},
		dummy = { x = DUMMY[1], z = DUMMY[2] },
	}
	for i, p in PITS do
		table.insert(f.pits, { name = "Pit" .. i, x = p[1], z = p[2] })
	end
	for _, p in PADS do
		table.insert(f.pads, { x = p[1], z = p[2], half = 2 })
	end
	local function prop(kind: string, x: number, z: number, r: number)
		table.insert(f.props, { kind = kind, x = x, z = z, r = r })
	end
	for _, p in PILLARS do
		prop("Pillar", p[1], p[2], 2.5 * sqrt(2))
	end
	for _, b in BARRELS do
		prop("Barrels", b[1], b[2], 3.6)
	end
	for _, c in CRATES do
		prop("Crates", c[1], c[2], 3.5)
	end
	prop("Dummy", DUMMY[1], DUMMY[2], 1.5 * sqrt(2))
	for _, r in RACKS do
		prop("Rack", r[1], r[2], 2.2)
	end
	prop("Sign", SIGN[1], SIGN[2], 2.3)
	for _, r in RUBBLE do
		prop("Rubble", r[1], r[2], 2.5)
	end
	for _, w in WALLS do
		for _, u in TORCH_U do
			local x, y, z = wallPoint(w, u, 9.5 + 0.3, 1.4 + 1.0)
			table.insert(f.torches, { x = x, y = y, z = z })
		end
	end
	return f
end

---------------------------------------------------------------------------- clearances (1.2)

local function rectDist(x: number, z: number, r): number
	local dx = max(r.x1 - x, 0, x - r.x2)
	local dz = max(r.z1 - z, 0, z - r.z2)
	return sqrt(dx * dx + dz * dz)
end

-- Smallest value of every check in the 1.2 table. Rubble piles (low, at most 1.4 high,
-- walked round like a kerb) are left out of the prop-to-prop walkway check, as in the
-- designer's own check.
function ArenaLayout.clearances(f)
	local out = {
		pitProp = math.huge, pitWall = math.huge, pitPit = math.huge, pitSafe = math.huge,
		pitPad = math.huge, padProp = math.huge, propProp = math.huge, propRoad = math.huge,
	}
	local R = f.pitRim
	for i, p in f.pits do
		for _, q in f.props do
			out.pitProp = min(out.pitProp, hypot(p.x - q.x, p.z - q.z) - R - q.r)
		end
		out.pitWall = min(out.pitWall, f.inner - max(abs(p.x), abs(p.z)) - 4)
		out.pitSafe = min(out.pitSafe, rectDist(p.x, p.z, f.safeZone) - R)
		for _, a in f.pads do
			local r = { x1 = a.x - a.half, x2 = a.x + a.half, z1 = a.z - a.half, z2 = a.z + a.half }
			out.pitPad = min(out.pitPad, rectDist(p.x, p.z, r))
		end
		for j = i + 1, #f.pits do
			local q = f.pits[j]
			out.pitPit = min(out.pitPit, hypot(p.x - q.x, p.z - q.z) - 2 * R)
		end
	end
	for _, a in f.pads do
		for _, q in f.props do
			out.padProp = min(out.padProp, hypot(a.x - q.x, a.z - q.z) - a.half * sqrt(2) - q.r)
		end
	end
	for i, a in f.props do
		out.propRoad = min(out.propRoad, min(abs(a.x), abs(a.z)) - a.r - 4)
		for j = i + 1, #f.props do
			local b = f.props[j]
			if a.kind ~= "Rubble" and b.kind ~= "Rubble" then
				out.propProp = min(out.propProp, hypot(a.x - b.x, a.z - b.z) - a.r - b.r)
			end
		end
	end
	return out
end

---------------------------------------------------------------------------- rng

local function newRng(seed: number)
	local s = floor(abs(seed) * 7919 + 12345) % 2147483646 + 1
	local r = {}
	function r.next(): number
		s = (s * 48271) % 2147483647
		return (s - 1) / 2147483646
	end
	function r.u(a: number, b: number): number
		return a + (b - a) * r.next()
	end
	function r.int(a: number, b: number): number
		return min(b, a + floor(r.next() * (b - a + 1)))
	end
	function r.chance(p: number): boolean
		return r.next() < p
	end
	return r
end
ArenaLayout.newRng = newRng

---------------------------------------------------------------------------- matrices

type M3 = { number }

local function Rx(d: number): M3
	local c, s = cos(rad(d)), sin(rad(d))
	return { 1, 0, 0, 0, c, -s, 0, s, c }
end
local function Ry(d: number): M3
	local c, s = cos(rad(d)), sin(rad(d))
	return { c, 0, s, 0, 1, 0, -s, 0, c }
end
local function Rz(d: number): M3
	local c, s = cos(rad(d)), sin(rad(d))
	return { c, -s, 0, s, c, 0, 0, 0, 1 }
end
local I3: M3 = { 1, 0, 0, 0, 1, 0, 0, 0, 1 }
local function mul(a: M3, b: M3): M3
	return {
		a[1] * b[1] + a[2] * b[4] + a[3] * b[7], a[1] * b[2] + a[2] * b[5] + a[3] * b[8], a[1] * b[3] + a[2] * b[6] + a[3] * b[9],
		a[4] * b[1] + a[5] * b[4] + a[6] * b[7], a[4] * b[2] + a[5] * b[5] + a[6] * b[8], a[4] * b[3] + a[5] * b[6] + a[6] * b[9],
		a[7] * b[1] + a[8] * b[4] + a[9] * b[7], a[7] * b[2] + a[8] * b[5] + a[9] * b[8], a[7] * b[3] + a[8] * b[6] + a[9] * b[9],
	}
end
local function app(m: M3, x: number, y: number, z: number): (number, number, number)
	return m[1] * x + m[2] * y + m[3] * z, m[4] * x + m[5] * y + m[6] * z, m[7] * x + m[8] * y + m[9] * z
end
-- Euler angles (degrees) for CFrame.Angles: m = Rx(a) * Ry(b) * Rz(c)
local function euler(m: M3): (number, number, number)
	local s = math.clamp(m[3], -1, 1)
	local b = math.asin(s)
	local a, c
	if abs(s) < 0.999999 then
		a = atan2(-m[6], m[9])
		c = atan2(-m[2], m[1])
	else
		a = atan2(m[8], m[5])
		c = 0
	end
	return deg(a), deg(b), deg(c)
end
ArenaLayout.euler = euler

-- A frame is a position plus a rotation.
type Frame = { x: number, y: number, z: number, m: M3 }

local function frame(x: number, y: number, z: number, m: M3?): Frame
	return { x = x, y = y, z = z, m = m or I3 }
end
local function sub(f: Frame, x: number, y: number, z: number, m: M3?): Frame
	local dx, dy, dz = app(f.m, x, y, z)
	return { x = f.x + dx, y = f.y + dy, z = f.z + dz, m = if m then mul(f.m, m) else f.m }
end
local function wallFrame(w): Frame
	return frame(w.ox, 0, w.oz, Ry(w.yaw))
end
local function rot(a: number, b: number, c: number): M3
	return mul(Rx(a), mul(Ry(b), Rz(c)))
end
local GEM = rot(Shapes.GEM[1], Shapes.GEM[2], Shapes.GEM[3])

---------------------------------------------------------------------------- part builder

local G: any -- the generation in progress

type Opt = {
	shape: string?,
	collide: boolean?,
	query: boolean?,
	transparency: number?,
	kind: string?,
	name: string?,
	model: string?,
	gui: any?,
	shadow: boolean?,
	neon: boolean?,
}

-- Adds one part at frame `f` (its centre) in palette colour `col`. SmoothPlastic unless opt.neon. Returns
-- the part.
local function add(cat: string, f: Frame, sx: number, sy: number, sz: number, col: { number }, o: Opt?)
	local opt: Opt = o or {}
	local rx, ry, rz = euler(f.m)
	local collide = if opt.collide == nil then false else opt.collide
	local mat = if opt.neon then "Neon" else "SmoothPlastic"
	local p = {
		cat = cat,
		kind = opt.kind,
		model = opt.model or G.model,
		name = opt.name or opt.kind or mat,
		shape = opt.shape or "Block",
		size = { x = sx, y = sy, z = sz },
		pos = { x = f.x, y = f.y, z = f.z },
		rot = { x = rx, y = ry, z = rz },
		color = { r = col[1], g = col[2], b = col[3] },
		material = mat,
		collide = collide,
		query = if opt.query == nil then collide else opt.query,
		shadow = Shapes.castShadow(sx, sy, sz, f.m, mat, opt.transparency, opt.shadow),
		transparency = opt.transparency,
		gui = opt.gui,
	}
	table.insert(G.parts, p)
	return p
end

-- A compound shape (Shapes.cone, tent, hex) at frame `f`: every piece is a turned copy.
local function addPieces(cat: string, f: Frame, pieces: { any }, col: { number }, shape: string, o: Opt?)
	local opt = table.clone(o or {}) :: Opt
	opt.shape = shape
	for _, q in pieces do
		add(cat, sub(f, q.x, q.y, q.z, Ry(q.yaw)), q.sx, q.sy, q.sz, col, opt)
	end
end

local function model(name: string, attrs: { [string]: any }?, primary: string?)
	G.models[name] = { attrs = attrs or {}, primary = primary }
	G.model = name
end

---------------------------------------------------------------------------- helpers for placement

local function inSafe(x: number, z: number, pad: number): boolean
	return x >= SAFE.x1 - pad and x <= SAFE.x2 + pad and z >= SAFE.z1 - pad and z <= SAFE.z2 + pad
end
local function nearPit(x: number, z: number, d: number): boolean
	for _, p in PITS do
		if hypot(x - p[1], z - p[2]) < d then
			return true
		end
	end
	return false
end

-- The small rock of the low-poly guide (2.2): one tilted block, its origin on the ground.
local function smallRock(cat: string, x: number, z: number, s: number, yaw: number, col: { number }, o: Opt?)
	add(cat, frame(x, 0.35 * s, z, rot(18, yaw, 12)), 2.2 * s, 1.4 * s, 1.8 * s, col, o)
end

---------------------------------------------------------------------------- floor (2.10)

local function buildFloor()
	local r = G.rng
	G.model = nil
	-- the sandy courtyard: one slab, its top is the floor (y 0)
	add("Floor", frame(0, -1.25, 0), 160, 2.5, 160, C.SAND, { collide = true, name = "Slab", shadow = false })
	-- pale paved roads (overlays, no collision): north-south, west, east
	add("Floor", frame(0, 0.04, -12), 8, 0.08, 128, C.STONE_LIGHT, { kind = "Road", shadow = false })
	add("Floor", frame(-40, 0.04, 0), 72, 0.08, 8, C.STONE_LIGHT, { kind = "Road", shadow = false })
	add("Floor", frame(40, 0.04, 0), 72, 0.08, 8, C.STONE_LIGHT, { kind = "Road", shadow = false })
	-- the safe zone's flagstones
	add("Floor", frame(0, 0.04, 64), 40, 0.08, 24, C.STONE_LIGHT, { kind = "Flag", shadow = false })
	-- the centre medallion: an eight-point star with a gold diamond
	model("Medallion")
	add("Floor", frame(0, 0.06, 0), 10, 0.12, 10, C.STONE, { kind = "Medallion", shadow = false })
	add("Floor", frame(0, 0.07, 0, Ry(45)), 10, 0.14, 10, C.STONE, { kind = "Medallion", shadow = false })
	add("Floor", frame(0, 0.08, 0, Ry(22.5)), 3, 0.16, 3, C.GOLD, { kind = "Medallion", shadow = false })
	G.model = nil
	-- 40 paving stones, off the road lines, the safe zone and the pits
	local n = 0
	while n < 40 do
		local x, z = r.u(-74, 74), r.u(-74, 74)
		if not (abs(x) < 6.5 or abs(z) < 6.5 or nearPit(x, z, 6) or inSafe(x, z, 2)) then
			add("Floor", frame(x, 0.06, z, Ry(r.u(0, 360))), r.u(2.4, 4), 0.12, r.u(1.8, 3), C.STONE,
				{ kind = "Stone", shadow = false })
			n += 1
		end
	end
end

---------------------------------------------------------------------------- walls (2.10)

local function buildWalls()
	for _, w in WALLS do
		local wf = wallFrame(w)
		local len = if w.name == "North" or w.name == "South" then 160 else 152
		model(w.name .. "Wall")
		if w.name == "South" or w.name == "North" then
			-- the town gate (town hub note) and the Thornwood gate (world note): the core leaves the 12 x 12
			-- opening free
			for _, s in { -1, 1 } do
				add("Walls", sub(wf, s * 43, 8, -2), 74, 16, 4, C.STONE, { collide = true, name = "Core" })
			end
			add("Walls", sub(wf, 0, 14, -2), 12, 4, 4, C.STONE, { collide = true, name = "Core" })
			for _, s in { -1, 1 } do
				add("Walls", sub(wf, s * 43, 1.2, 0.3), 74, 2.4, 0.6, C.STONE_DARK, { name = "Plinth" })
			end
		else
			add("Walls", sub(wf, 0, 8, -2), len, 16, 4, C.STONE, { collide = true, name = "Core" })
			add("Walls", sub(wf, 0, 1.2, 0.3), len, 2.4, 0.6, C.STONE_DARK, { name = "Plinth" })
		end
		add("Walls", sub(wf, 0, 16.5, -2), len + 0.8, 1, 4.8, C.STONE_LIGHT, { name = "Coping" })
		for k = 0, 11 do
			add("Walls", sub(wf, -66 + 12 * k, 18.2, -0.8), 4, 2.4, 1.6, C.STONE_LIGHT, { name = "Merlon" })
		end
		add("Walls", sub(wf, 0, 48, 0), 160, 64, 6, C.INK, { collide = true, query = false, transparency = 1, name = "WallCap" })
	end
	G.model = nil
end

local function buildTowers()
	local r = G.rng
	for _, s in { { -1, -1 }, { 1, -1 }, { 1, 1 }, { -1, 1 } } do
		local x, z = 76 * s[1], 76 * s[2]
		model(string.format("Tower%d%d", s[1] + 1, s[2] + 1))
		local t = frame(x, 0, z)
		add("Towers", sub(t, 0, 11, 0), 8, 22, 8, C.STONE, { collide = true, name = "Body" })
		add("Towers", sub(t, 0, 22.6, 0), 9.6, 1.2, 9.6, C.STONE_LIGHT, { collide = true, name = "TopSlab" })
		addPieces("Towers", sub(t, 0, 23.2, 0), Shapes.cone(10, 8), C.ROOF_RED, "Wedge", { name = "TowerRoof" })
		add("Towers", sub(t, 0, 32.7, 0), 0.3, 3, 0.3, C.IRON, { name = "FlagPole" })
		local banner = if r.chance(0.5) then C.CLOTH_RED else C.SLATE_BLUE
		add("Towers", sub(t, 1.05, 33.5, 0), 1.8, 1.2, 0.12, banner, { name = "Flag" })
	end
	G.model = nil
end

local function buildGates()
	for _, w in WALLS do
		local g = wallFrame(w)
		model(w.name .. "Gate")
		local open = w.name == "South" or w.name == "North" -- the ways to the town and to Thornwood
		if not open then
			add("Gates", sub(g, 0, 6, 0.3), 12, 12, 0.5, C.WOOD_DARK, { collide = true, name = "DoorBacking" })
			for _, y in { 3, 9 } do
				add("Gates", sub(g, 0, y, 0.7), 11.6, 0.6, 0.3, C.IRON, { name = "DoorBand" })
			end
		end
		for _, u in { -7.2, 7.2 } do
			add("Gates", sub(g, u, 7, 0.7), 2.4, 14, 1.4, C.STONE_LIGHT, { name = "Pier" })
		end
		add("Gates", sub(g, 0, 13, 0.7), 16.8, 2, 1.4, C.STONE_LIGHT, { name = "Lintel" })
		add("Gates", sub(g, 0, 14.2, 0.8, Rz(45)), 1.4, 1.4, 1.6, C.GOLD, { name = "Keystone" })
	end
	G.model = nil
end

---------------------------------------------------------------------------- pits (2.10)

local function buildPits()
	for _, pit in G.features.pits do
		model(pit.name, { SpawnPoint = { x = pit.x, y = 1.06, z = pit.z }, Pit = true }, "Ember")
		local pf = frame(pit.x, 0, pit.z)
		for _, s in { -1, 1 } do
			add("Pits", sub(pf, 0, 0.3, s * 3.8), 8.8, 0.6, 1.2, C.STONE, { collide = true, name = "Rim" })
		end
		for _, s in { -1, 1 } do
			add("Pits", sub(pf, s * 3.8, 0.3, 0), 1.2, 0.6, 6.4, C.STONE, { collide = true, name = "Rim" })
		end
		add("Pits", sub(pf, 0, 0.05, 0), 7.6, 0.1, 7.6, C.STONE_DARK, { name = "PitFloor", shadow = false })
		add("Pits", sub(pf, 0, 0.06, 0, Ry(45)), 4, 0.12, 4, C.EMBER, { neon = true, transparency = 0.3, name = "Ember" })
		add("Pits", sub(pf, 0, 0.3, 0), 7, 0.2, 0.5, C.IRON, { name = "Grate" })
		add("Pits", sub(pf, 0, 0.31, 0), 0.5, 0.2, 7, C.IRON, { name = "Grate" })
	end
	G.model = nil
end

---------------------------------------------------------------------------- props (2.9, 2.10)

local function buildPillars()
	for i, p in PILLARS do
		model("Pillar" .. i)
		local f = frame(p[1], 0, p[2])
		add("Pillars", sub(f, 0, 0.5, 0), 5, 1, 5, C.STONE_DARK, { collide = true, name = "Plinth" })
		add("Pillars", sub(f, 0, 5.5, 0, Ry(45)), 3.2, 9, 3.2, C.STONE, { collide = true, name = "Shaft" })
		add("Pillars", sub(f, 0, 10.5, 0, Ry(45)), 4.2, 1, 4.2, C.STONE_LIGHT, { collide = true, name = "Capital" })
		add("Pillars", sub(f, 0, 11.4, 0), 5.2, 0.8, 5.2, C.STONE_LIGHT, { collide = true, name = "Abacus" })
	end
	G.model = nil
end

local function buildTorches()
	local i = 0
	for _, w in WALLS do
		local wf = wallFrame(w)
		for _, u in TORCH_U do
			i += 1
			local l = G.features.torches[i]
			model("Torch" .. i, { LightPos = { x = l.x, y = l.y, z = l.z } }, "Flame")
			local t = sub(wf, u, 0, 0)
			add("Torches", sub(t, 0, 7.2, 0.7), 0.4, 0.4, 1.4, C.IRON, { name = "Bracket" })
			add("Torches", sub(t, 0, 8.0, 1.4), 0.5, 2.2, 0.5, C.WOOD, { name = "Stick" })
			add("Torches", sub(t, 0, 9.5, 1.4, GEM), 0.8, 0.8, 0.8, C.FIRE, { neon = true, name = "Flame" })
		end
	end
	G.model = nil
end

local function buildBanners()
	local i = 0
	for _, w in WALLS do
		local wf = wallFrame(w)
		for _, u in BANNER_U do
			i += 1
			model("Banner" .. i)
			local cloth = if u < 0 then C.CLOTH_RED else C.SLATE_BLUE
			local b = sub(wf, u, 0, 0)
			add("Banners", sub(b, 0, 14.2, 0.35), 3.6, 0.3, 0.3, C.IRON, { name = "Rod" })
			add("Banners", sub(b, 0, 10, 0.3), 3, 8, 0.2, cloth, { name = "Cloth" })
			add("Banners", sub(b, 0, 6.25, 0.3), 3.1, 0.5, 0.24, C.GOLD, { name = "Trim" })
		end
	end
	G.model = nil
end

-- A barrel (2.9): a hexagonal prism, origin at its base; the first block collides.
local function barrel(f: Frame)
	for k, q in Shapes.hex(1.4, 3.2) do
		add("Barrels", sub(f, 0, 1.6, 0, Ry(q.yaw)), q.sx, q.sy, q.sz, C.WOOD, { collide = k == 1, name = "Body" })
	end
end

local function buildBarrels()
	local r = G.rng
	for ci, c in BARRELS do
		model("Barrels" .. ci)
		local n = c[3]
		local a0 = r.u(0, 360)
		for k = 1, n do
			local a = rad(a0 + 360 / n * k)
			local x, z = c[1] + 1.35 * cos(a), c[2] + 1.35 * sin(a)
			local yaw = r.u(0, 360)
			local f
			if r.chance(0.25) then
				-- tipped: lying on its side, axis horizontal, centre 1.2 up
				f = sub(frame(x, 1.2, z, Ry(yaw)), 0, 0, 0, Rx(90))
				f = sub(f, 0, -1.6, 0)
			else
				f = frame(x, 0, z, Ry(yaw))
			end
			barrel(f)
		end
	end
	G.model = nil
end

-- A crate (2.9), origin at its centre.
local function crate(f: Frame)
	add("Crates", f, 3, 3, 3, C.WOOD_LIGHT, { collide = true, name = "Body" })
	add("Crates", sub(f, 0, 0.9, 0), 3.1, 0.5, 3.1, C.WOOD_DARK, { name = "Band" })
end

local function buildCrates()
	local r = G.rng
	for i, c in CRATES do
		model("Crates" .. i)
		local s = frame(c[1], 0, c[2], Ry(r.u(0, 90)))
		crate(sub(s, -1.6, 1.5, 0, Ry(r.u(0, 20))))
		crate(sub(s, 1.6, 1.5, 0, Ry(r.u(0, 20))))
		crate(sub(s, 0, 4.5, 0, Ry(r.u(0, 20))))
	end
	G.model = nil
end

local function buildDummy()
	model("TrainingDummy", { Health = 500, MaxHealth = 500, Dummy = true }, "DummyHit")
	local d = frame(DUMMY[1], 0, DUMMY[2])
	add("Dummy", sub(d, 0, 0.3, 0), 3, 0.6, 3, C.WOOD_DARK, { collide = true, name = "Base" })
	add("Dummy", sub(d, 0, 2.9, 0), 0.6, 4.6, 0.6, C.WOOD, { collide = true, name = "Post" })
	add("Dummy", sub(d, 0, 4.2, 0), 3.2, 0.5, 0.5, C.WOOD, { name = "Crossarm" })
	add("Dummy", sub(d, 0, 3.5, 0), 1.8, 2.2, 1.1, C.SAND, { collide = true, name = "Sack" })
	add("Dummy", sub(d, 0, 5.3, 0, GEM), 1.2, 1.2, 1.2, C.SAND, { name = "Head" })
	add("Dummy", sub(d, 0, 3.5, -0.6, Rz(45)), 1.2, 1.2, 0.1, C.CLOTH_RED, { name = "Target" })
	add("Dummy", sub(d, 0, 3.2, 0), 3, 6.4, 3, C.INK, { query = true, transparency = 1, name = "DummyHit" })
	G.model = nil
end

local function buildRacks()
	for i, rk in RACKS do
		model("WeaponRack" .. i)
		local f = frame(rk[1], 0, rk[2])
		add("Racks", sub(f, 0, 0.15, 0), 4, 0.3, 1.2, C.WOOD_DARK, { collide = true, name = "Base" })
		for _, x in { -1.85, 1.85 } do
			add("Racks", sub(f, x, 2.15, 0), 0.4, 4, 0.4, C.WOOD, { name = "Post" })
		end
		add("Racks", sub(f, 0, 3, 0), 4, 0.3, 0.3, C.WOOD, { name = "Bar" })
		for _, x in { -0.7, 0.7 } do
			add("Racks", sub(f, x, 1.9, -0.15), 0.3, 3, 0.1, C.STEEL, { name = "Blade" })
		end
	end
	G.model = nil
end

local function buildSign()
	model("SafeZoneSign")
	local f = frame(SIGN[1], 0, SIGN[2])
	for _, x in { -1.5, 1.5 } do
		add("Sign", sub(f, x, 2.2, 0), 0.4, 4.4, 0.4, C.WOOD, { collide = true, name = "SignPost" })
	end
	add("Sign", sub(f, 0, 3.8, 0), 4.2, 1.8, 0.2, C.WOOD_LIGHT, {
		name = "Board",
		gui = { face = "Front", lines = { "TRAINING YARD", "SAFE ZONE" }, color = C.INK },
	})
	addPieces("Sign", sub(f, 0, 4.7, 0), Shapes.tent(4.6, 0.6, 0.8), C.WOOD_DARK, "Wedge", { name = "SignRoof" })
	G.model = nil
end

local function buildSafeZone()
	G.model = nil
	add("Kerb", frame(-12, 0.6, 52), 16, 1.2, 1, C.STONE_LIGHT, { collide = true, name = "Kerb" })
	add("Kerb", frame(12, 0.6, 52), 16, 1.2, 1, C.STONE_LIGHT, { collide = true, name = "Kerb" })
	add("Kerb", frame(-20, 0.6, 64), 1, 1.2, 24, C.STONE_LIGHT, { collide = true, name = "Kerb" })
	add("Kerb", frame(20, 0.6, 64), 1, 1.2, 24, C.STONE_LIGHT, { collide = true, name = "Kerb" })
	for i, p in PADS do
		add("Pads", frame(p[1], 0.2, p[2]), 4, 0.4, 4, C.SAND, { collide = true, name = "Pad" .. i }) -- players spawn in the town now
	end
	G.model = nil
end

-- Rubble piles: three small rocks each, only the biggest collides.
local function buildRubble()
	local r = G.rng
	for i, c in RUBBLE do
		model("Rubble" .. i)
		local stones = {}
		for _ = 1, 3 do
			local a, d = r.u(0, 2 * math.pi), r.u(0, 1.6)
			table.insert(stones, { x = c[1] + d * cos(a), z = c[2] + d * sin(a), s = r.u(0.7, 1.1), yaw = r.u(0, 360) })
		end
		local big = 1
		for k, st in stones do
			if st.s > stones[big].s then
				big = k
			end
		end
		for k, st in stones do
			smallRock("Rubble", st.x, st.z, st.s, st.yaw, C.STONE, { collide = k == big, name = "Stone" })
		end
	end
	G.model = nil
end

---------------------------------------------------------------------------- generate

function ArenaLayout.generate(seed: number?)
	G = {
		rng = newRng(seed or ArenaLayout.SEED),
		parts = {},
		models = {},
		model = nil,
		features = ArenaLayout.features(),
	}
	buildFloor()
	buildWalls()
	buildTowers()
	buildGates()
	buildPits()
	buildPillars()
	buildTorches()
	buildBanners()
	buildBarrels()
	buildCrates()
	buildDummy()
	buildRacks()
	buildSign()
	buildSafeZone()
	buildRubble()
	local out = { parts = G.parts, models = G.models, features = G.features }
	G = nil
	return out
end

return ArenaLayout
