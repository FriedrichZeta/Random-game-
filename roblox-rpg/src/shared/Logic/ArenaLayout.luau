--!strict
-- The Training Yard (look notes section 1) as plain data. Pure: no Roblox APIs, so Lune
-- can test it; src/server/BuildArena.server.luau turns it into Instances.
--
-- features() is the layout the clearances and the server use (pits, pads, props, the safe
-- zone, torch lights). generate(seed) is every part: { cat, kind, model, name, shape,
-- size, pos, rot, color, material, collide, query, shadow, transparency, reflectance, gui }.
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

---------------------------------------------------------------------------- palette (1.3)

local C = {
	MORTAR = { 62, 56, 50 },
	TILE = { { 122, 114, 102 }, { 108, 101, 92 }, { 132, 124, 110 }, { 98, 92, 86 }, { 116, 106, 94 } },
	ROAD = { 150, 142, 128 },
	FLAG = { 156, 150, 140 },
	PIT = { 46, 40, 38 },
	WALL_A = { 128, 122, 114 },
	WALL_B = { 118, 112, 106 },
	WALL_C = { 138, 132, 122 },
	WALL_D = { 108, 104, 100 },
	SOOT = { 92, 86, 80 },
	TOWER = { 124, 118, 110 },
	MOSS = { 82, 104, 62 },
	CRACK = { 44, 40, 38 },
	PUDDLE = { 70, 82, 90 },
	IRON = { 46, 46, 50 },
	WOOD = { 112, 76, 46 },
	WOOD_D = { 84, 56, 34 },
	ROPE = { 176, 150, 104 },
	BANNER_RED = { 140, 34, 38 },
	BANNER_BLUE = { 40, 62, 120 },
	GOLD = { 196, 156, 60 },
	FLAME = { 255, 170, 70 },
	EMBER = { 255, 110, 50 },
	STRAW = { 190, 160, 100 },
	DOOR = { 34, 26, 20 },
	WRAP = { 60, 44, 32 },
	BONE = { 206, 196, 170 },
	PAD = { 196, 164, 88 },
	TARGET_RED = { 176, 44, 40 },
	TARGET_WHITE = { 226, 220, 206 },
}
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
local BANNER_U = { -56, -24, 24, 56 }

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

local V = Rz(90) -- a Cylinder's length along Y
local Y90 = Ry(90) -- a Cylinder's length along Z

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

---------------------------------------------------------------------------- part builder

local G: any -- the generation in progress

local function clampC(v: number): number
	return math.clamp(floor(v + 0.5), 0, 255)
end
local function jitter(c, amt: number)
	local r = G.rng
	return { clampC(c[1] + r.u(-amt, amt)), clampC(c[2] + r.u(-amt, amt)), clampC(c[3] + r.u(-amt, amt)) }
end
local function shade(c, d: number)
	return { clampC(c[1] + d), clampC(c[2] + d), clampC(c[3] + d) }
end

type Opt = {
	shape: string?,
	collide: boolean?,
	query: boolean?,
	transparency: number?,
	reflectance: number?,
	kind: string?,
	name: string?,
	model: string?,
	gui: any?,
	shadow: boolean?,
}

-- Adds one part at frame `f` (its centre). Returns the part.
local function add(cat: string, f: Frame, sx: number, sy: number, sz: number, col, mat: string, o: Opt?)
	local opt: Opt = o or {}
	local rx, ry, rz = euler(f.m)
	local collide = if opt.collide == nil then false else opt.collide
	local small = min(sx, sy, sz) < 1
	local p = {
		cat = cat,
		kind = opt.kind,
		model = opt.model or G.model,
		name = opt.name or opt.kind or mat,
		shape = opt.shape or "Block",
		size = { x = sx, y = sy, z = sz },
		pos = { x = f.x, y = f.y, z = f.z },
		rot = { x = rx, y = ry, z = rz },
		color = { r = clampC(col[1]), g = clampC(col[2]), b = clampC(col[3]) },
		material = mat,
		collide = collide,
		query = if opt.query == nil then collide else opt.query,
		shadow = if small or (opt.transparency or 0) >= 1 then false else (if opt.shadow == nil then true else opt.shadow),
		transparency = opt.transparency,
		reflectance = opt.reflectance,
		gui = opt.gui,
	}
	table.insert(G.parts, p)
	return p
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
local function nearProp(x: number, z: number, extra: number): boolean
	for _, q in G.features.props do
		if hypot(x - q.x, z - q.z) < q.r + extra then
			return true
		end
	end
	return false
end
local function onRoad(x: number, z: number, half: number): boolean
	return abs(x) < half or abs(z) < half
end

---------------------------------------------------------------------------- floor (1.1, 1.4, 1.6)

local function isPitTile(x: number, z: number): boolean
	for _, p in PITS do
		if p[1] == x and p[2] == z then
			return true
		end
	end
	return false
end

local function buildFloor()
	local r = G.rng
	G.model = nil
	add("Floor", frame(0, -2.0, 0), 160, 3, 160, C.MORTAR, "Slate", { collide = true, name = "Slab" })
	for i = -9, 9 do
		for j = -9, 9 do
			local x, z = 8 * i, 8 * j
			local h = r.u(-0.04, 0.04)
			if isPitTile(x, z) then
				add("Floor", frame(x, -0.25, z), 7.8, 0.5, 7.8, jitter(C.PIT, 3), "Basalt", { collide = true, kind = "PitTile" })
			elseif i == 0 or j == 0 then
				add("Floor", frame(x, -0.25 + h, z), 7.8, 0.5, 7.8, jitter(C.ROAD, 5), "Pavement", { collide = true, kind = "Road" })
			elseif i >= -2 and i <= 2 and j >= 7 then
				add("Floor", frame(x, -0.25 + h, z), 7.8, 0.5, 7.8, jitter(C.FLAG, 4), "Slate", { collide = true, kind = "Flag" })
			else
				local tint = C.TILE[r.int(1, #C.TILE)]
				local mat = if r.chance(0.7) then "Cobblestone" else "Slate"
				add("Floor", frame(x, -0.25 + h, z), 7.8, 0.5, 7.8, jitter(tint, 5), mat, { collide = true, kind = "Tile" })
			end
		end
	end

	-- Loose stones (240)
	local n = 0
	while n < 240 do
		local x, z = r.u(-74, 74), r.u(-74, 74)
		if not (abs(x) < 2.5 or abs(z) < 2.5 or nearPit(x, z, 6) or inSafe(x, z, 2)) then
			local tint = C.TILE[r.int(1, #C.TILE)]
			add("Floor", frame(x, r.u(0.08, 0.12), z, Ry(r.u(0, 360))), r.u(1.6, 3.2), r.u(0.12, 0.2), r.u(1.2, 2.4),
				shade(tint, r.u(-12, 12)), "Slate", { kind = "Stone" })
			n += 1
		end
	end

	-- Moss (60) within 6 of a wall, a pillar or a crate stack
	n = 0
	while n < 60 do
		local x, z
		local pick = r.int(1, 3)
		if pick == 1 then
			local w = WALLS[r.int(1, 4)]
			x, _, z = wallPoint(w, r.u(-70, 70), 0, r.u(1, 6))
		else
			local list = if pick == 2 then PILLARS else CRATES
			local c = list[r.int(1, #list)]
			local a, d = r.u(0, 2 * math.pi), r.u(3.6, 6)
			x, z = c[1] + d * cos(a), c[2] + d * sin(a)
		end
		if not (onRoad(x, z, 5) or inSafe(x, z, 3) or nearPit(x, z, 6) or nearProp(x, z, 0.8)) then
			local d = r.u(2, 6)
			add("Floor", frame(x, 0.1, z, V), 0.06, d, d, jitter(C.MOSS, 6), "Grass", { kind = "Moss", shape = "Cylinder" })
			n += 1
		end
	end

	-- Cracks (60)
	n = 0
	while n < 60 do
		local x, z = r.u(-72, 72), r.u(-72, 72)
		if not (inSafe(x, z, 1) or nearPit(x, z, 6) or nearProp(x, z, 0)) then
			add("Floor", frame(x, 0.05, z, Ry(r.u(0, 180))), r.u(3, 8), 0.05, 0.18, C.CRACK, "Slate", { kind = "Crack" })
			n += 1
		end
	end

	-- Puddles (14)
	n = 0
	while n < 14 do
		local x, z, d = r.u(-70, 70), r.u(-70, 70), r.u(3, 7)
		if not (onRoad(x, z, 4 + d / 2) or inSafe(x, z, d) or nearPit(x, z, 6 + d / 2) or nearProp(x, z, d / 2)) then
			add("Floor", frame(x, 0.03, z, V), 0.04, d, d, C.PUDDLE, "Glass",
				{ kind = "Puddle", shape = "Cylinder", reflectance = 0.25, transparency = 0.25 })
			n += 1
		end
	end

	-- Centre medallion: 24 ring segments + 8 star boxes (no collision)
	model("Medallion")
	for k = 0, 23 do
		local a = rad(15 * k)
		local yaw = deg(atan2(-cos(a), -sin(a))) -- local +X along the tangent (-sin a, cos a)
		add("Floor", frame(12 * cos(a), 0.08, 12 * sin(a), Ry(yaw)), 4.4, 0.1, 1.2, shade(C.TILE[3], 14), "Slate",
			{ kind = "Medallion" })
	end
	for k = 0, 3 do
		add("Floor", frame(0, 0.085, 0, Ry(45 * k)), 10, 0.1, 0.5, shade(C.TILE[4], -10), "Slate", { kind = "Medallion" })
		add("Floor", frame(0, 0.075, 0, Ry(22.5 + 45 * k)), 5, 0.1, 0.4, shade(C.TILE[4], -10), "Slate", { kind = "Medallion" })
	end
	G.model = nil
end

---------------------------------------------------------------------------- walls (1.4, 1.9)

local function buildWalls()
	local r = G.rng
	for _, w in WALLS do
		local wf = wallFrame(w)
		local len = if w.name == "North" or w.name == "South" then 160 else 152
		model(w.name .. "Wall")
		if w.name == "South" or w.name == "North" then
			-- the town gate (town hub note) and the Thornwood gate (world note): the core leaves the 12 x 12
			-- opening free
			for _, s in { -1, 1 } do
				add("Walls", sub(wf, s * 43, 8, -2), 74, 16, 4, C.WALL_D, "Slate", { collide = true, name = "Core" })
			end
			add("Walls", sub(wf, 0, 14, -2), 12, 4, 4, C.WALL_D, "Slate", { collide = true, name = "Core" })
		else
			add("Walls", sub(wf, 0, 8, -2), len, 16, 4, C.WALL_D, "Slate", { collide = true, name = "Core" })
		end
		for k = 0, 3 do
			local y = 2 + 4 * k
			local blocks = {}
			if k % 2 == 0 then
				for n = 0, 17 do
					table.insert(blocks, { -68 + 8 * n, 8 })
				end
			else
				table.insert(blocks, { -70, 4 })
				for n = 0, 16 do
					table.insert(blocks, { -64 + 8 * n, 8 })
				end
				table.insert(blocks, { 70, 4 })
			end
			for _, b in blocks do
				local u, l = b[1], b[2]
				if not (abs(u) < 6 and y < 12) then
					local col
					if k == 0 then
						col = C.WALL_D
					else
						local roll = r.next()
						col = if roll < 0.6 then C.WALL_A elseif roll < 0.85 then C.WALL_B else C.WALL_C
					end
					local mat = if col == C.WALL_B then "Granite" elseif col == C.WALL_C then "Cobblestone" else "Slate"
					add("Walls", sub(wf, u, y, -0.5 + r.u(0, 0.25)), l - 0.1, 3.9, 1.0, jitter(col, 6), mat, { name = "Block" })
				end
			end
		end
		for k = 0, 23 do
			add("Walls", sub(wf, -69 + 6 * k, 17, -2), 3, 2, 1.4, jitter(C.WALL_A, 6), "Slate", { collide = true, name = "Merlon" })
		end
		if w.name == "South" or w.name == "North" then
			for _, s in { -1, 1 } do
				add("Walls", sub(wf, s * 39, 1, 0.3), 66, 2, 0.1, C.SOOT, "Slate", { name = "Soot" })
			end
		else
			add("Walls", sub(wf, 0, 1, 0.3), 144, 2, 0.1, C.SOOT, "Slate", { name = "Soot" })
		end
		add("Walls", sub(wf, 0, 48, 0), 160, 64, 6, C.WALL_D, "Slate",
			{ collide = true, query = false, transparency = 1, name = "WallCap" })

		-- 20 moss tufts along the foot of each wall
		model(w.name .. "Tufts")
		local n = 0
		while n < 20 do
			local u = r.u(-70, 70)
			if abs(u) > 9 then
				add("Tufts", sub(wf, u, 0.1, r.u(0.35, 0.6)), r.u(0.4, 0.9), 0.2, r.u(0.4, 0.9), jitter(C.MOSS, 6), "Grass",
					{ name = "Tuft" })
				n += 1
			end
		end
	end
	G.model = nil
end

local function buildTowers()
	local r = G.rng
	for _, s in { { -1, -1 }, { 1, -1 }, { 1, 1 }, { -1, 1 } } do
		local x, z = 76 * s[1], 76 * s[2]
		model(string.format("Tower%d%d", s[1] + 1, s[2] + 1))
		local t = frame(x, 0, z)
		add("Towers", sub(t, 0, 11, 0), 8, 22, 8, jitter(C.TOWER, 5), "Granite", { collide = true, name = "Body" })
		add("Towers", sub(t, 0, 22.4, 0), 9, 0.8, 9, jitter(C.TOWER, 5), "Granite", { collide = true, name = "TopSlab" })
		for _, o in { { -3.6, -3.6 }, { 0, -3.6 }, { 3.6, -3.6 }, { 3.6, 0 }, { 3.6, 3.6 }, { 0, 3.6 }, { -3.6, 3.6 }, { -3.6, 0 } } do
			add("Towers", sub(t, o[1], 23.8, o[2]), 1.6, 2, 1.6, jitter(C.WALL_A, 6), "Slate", { collide = true, name = "Merlon" })
		end
		add("Towers", sub(t, 0, 25.3, 0, V), 5, 0.25, 0.25, C.IRON, "Metal", { shape = "Cylinder", name = "FlagPole" })
		local banner = if r.chance(0.5) then C.BANNER_RED else C.BANNER_BLUE
		add("Towers", sub(t, 1.3, 26.9, 0), 2.4, 1.4, 0.1, banner, "Fabric", { name = "Flag" })
	end
	G.model = nil
end

local function buildGates()
	for _, w in WALLS do
		local g = wallFrame(w)
		model(w.name .. "Gate")
		local open = w.name == "South" or w.name == "North" -- the ways to the town and to Thornwood
		if not open then
			add("Gates", sub(g, 0, 6, 0.3), 12, 12, 0.5, C.DOOR, "Wood", { collide = true, name = "DoorBacking" })
		end
		for _, u in { -7.2, 7.2 } do
			add("Gates", sub(g, u, 7, 0.7), 2.4, 14, 1.4, jitter(C.TOWER, 5), "Granite", { name = "Pier" })
		end
		add("Gates", sub(g, 0, 13, 0.7), 16.8, 2, 1.4, jitter(C.TOWER, 5), "Granite", { name = "Lintel" })
		for i, s in { { 15.2, 12.4, 0.5 }, { 13.6, 13.3, 0.65 }, { 12.4, 14.2, 0.8 } } do
			add("Gates", sub(g, 0, s[2], s[3]), s[1], 0.9, 0.9, jitter(C.WALL_A, 6), "Slate", { name = "ArchStep" .. i })
		end
		add("Gates", sub(g, 0, 14.6, 0.8), 1.6, 2, 1.6, C.GOLD, "Metal", { name = "Keystone" })
		if not open then
			for k = 0, 6 do
				add("Gates", sub(g, -4.5 + 1.5 * k, 5.9, 0.9), 0.35, 11.4, 0.35, C.IRON, "Metal", { name = "Bar" })
			end
			for _, y in { 2.5, 6, 9.5 } do
				add("Gates", sub(g, 0, y, 1.0), 11.4, 0.35, 0.35, C.IRON, "Metal", { name = "CrossBar" })
			end
		end
	end
	G.model = nil
end

---------------------------------------------------------------------------- pits (1.5)

local function buildPits()
	local r = G.rng
	for _, pit in G.features.pits do
		model(pit.name, { SpawnPoint = { x = pit.x, y = 1.06, z = pit.z }, Pit = true }, "Ember")
		local pf = frame(pit.x, 0, pit.z)
		for k = 0, 11 do
			local a = 30 * k
			local x, z = 3.8 * cos(rad(a)), 3.8 * sin(rad(a))
			-- local +X along the tangent: yaw = -(a + 90)
			add("Pits", sub(pf, x, 0.25, z, Ry(-(a + 90))), 2.4, 0.5, 1.2, jitter(C.TOWER, 6), "Granite",
				{ collide = true, name = "Rim" })
		end
		for _, o in { -2, 0, 2 } do
			add("Pits", sub(pf, o, 0.35, 0), 0.25, 0.2, 7, C.IRON, "Metal", { name = "Grate" })
			add("Pits", sub(pf, 0, 0.36, o), 7, 0.2, 0.25, C.IRON, "Metal", { name = "Grate" })
		end
		for _ = 1, 3 do
			local a, d = r.u(0, 2 * math.pi), r.u(0.5, 2.5)
			add("Pits", sub(pf, d * cos(a), 0.2, d * sin(a), Ry(r.u(0, 180))), r.u(0.25, 0.35), 0.25, r.u(0.8, 1.2),
				jitter(C.BONE, 8), "Slate", { name = "Bone" })
		end
		add("Pits", sub(pf, 0, 0.06, 0, V), 0.05, 5, 5, C.EMBER, "Neon",
			{ shape = "Cylinder", transparency = 0.7, name = "Ember" })
	end
	G.model = nil
end

---------------------------------------------------------------------------- props (1.8)

local function buildPillars()
	for i, p in PILLARS do
		model("Pillar" .. i)
		local f = frame(p[1], 0, p[2])
		local function tw()
			return jitter(C.TOWER, 5)
		end
		add("Pillars", sub(f, 0, 0.5, 0), 5, 1, 5, tw(), "Granite", { collide = true, name = "Plinth" })
		add("Pillars", sub(f, 0, 1.4, 0, V), 1.0, 4.4, 4.4, tw(), "Granite", { collide = true, shape = "Cylinder", name = "BaseRing" })
		add("Pillars", sub(f, 0, 5.9, 0, V), 8.6, 3.6, 3.6, tw(), "Granite", { collide = true, shape = "Cylinder", name = "Shaft" })
		add("Pillars", sub(f, 0, 3, 0, V), 0.5, 4.0, 4.0, tw(), "Granite", { collide = true, shape = "Cylinder", name = "BandLow" })
		add("Pillars", sub(f, 0, 9, 0, V), 0.5, 4.0, 4.0, tw(), "Granite", { collide = true, shape = "Cylinder", name = "BandHigh" })
		add("Pillars", sub(f, 0, 10.5, 0, V), 1.2, 4.6, 4.6, tw(), "Granite", { collide = true, shape = "Cylinder", name = "Capital" })
		local off = if i == 3 then 0.15 else 0
		add("Pillars", sub(f, off, 11.5, 0), 5.2, 0.8, 5.2, tw(), "Granite", { collide = true, name = "Abacus" })
		add("Pillars", sub(f, 1.5, 1.05, 1.5, V), 0.1, 2.2, 2.2, jitter(C.MOSS, 6), "Grass", { shape = "Cylinder", name = "MossPatch" })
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
			add("Torches", sub(t, 0, 7.2, 0.7), 0.3, 0.3, 1.4, C.IRON, "Metal", { name = "Bracket" })
			add("Torches", sub(t, 0, 7.35, 1.4), 0.7, 0.2, 0.7, C.IRON, "Metal", { name = "Ring" })
			add("Torches", sub(t, 0, 7.9, 1.4, V), 2.4, 0.3, 0.3, C.WOOD_D, "WoodPlanks", { shape = "Cylinder", name = "Stick" })
			add("Torches", sub(t, 0, 8.9, 1.4, V), 0.8, 0.55, 0.55, C.WRAP, "Fabric", { shape = "Cylinder", name = "Wrap" })
			add("Torches", sub(t, 0, 9.5, 1.4), 0.7, 1.0, 0.7, C.FLAME, "Neon", { shape = "Ball", name = "Flame" })
		end
	end
	G.model = nil
end

local function buildBanners()
	local r = G.rng
	local i = 0
	for _, w in WALLS do
		local wf = wallFrame(w)
		for k, u in BANNER_U do
			i += 1
			model("Banner" .. i)
			local cloth = if k % 2 == 0 then C.BANNER_RED else C.BANNER_BLUE
			local L = 9 + r.u(-0.25, 0.25)
			local b = sub(wf, u, 0, 0)
			add("Banners", sub(b, 0, 14.2, 0.35), 3.6, 0.15, 0.15, C.IRON, "Metal", { shape = "Cylinder", name = "Rod" })
			add("Banners", sub(b, 0, 14.0 - L / 2, 0.3), 3, L, 0.12, jitter(cloth, 4), "Fabric", { name = "Cloth" })
			add("Banners", sub(b, 0, 14.0 - L + 0.25, 0.3), 3.1, 0.5, 0.16, C.GOLD, "Metal", { name = "Trim" })
		end
	end
	G.model = nil
end

local function barrel(f: Frame, idx: number)
	local wood = jitter(C.WOOD, 8)
	add("Barrels", sub(f, 0, 1.6, 0, V), 3.2, 2.4, 2.4, wood, "WoodPlanks", { collide = true, shape = "Cylinder", name = "Body" })
	add("Barrels", sub(f, 0, 0.6, 0, V), 0.2, 2.55, 2.55, C.IRON, "Metal", { shape = "Cylinder", name = "Hoop" })
	add("Barrels", sub(f, 0, 2.6, 0, V), 0.2, 2.55, 2.55, C.IRON, "Metal", { shape = "Cylinder", name = "Hoop" })
	add("Barrels", sub(f, 0, 3.2, 0, V), 0.12, 2.1, 2.1, C.WOOD_D, "WoodPlanks", { shape = "Cylinder", name = "Lid" })
	local _ = idx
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
			barrel(f, k)
		end
	end
	G.model = nil
end

local function crate(f: Frame)
	add("Crates", f, 3, 3, 3, jitter(C.WOOD, 8), "WoodPlanks", { collide = true, name = "Body" })
	add("Crates", sub(f, 0, 0.9, 0), 3.1, 0.35, 3.1, C.WOOD_D, "WoodPlanks", { name = "Batten" })
	add("Crates", sub(f, 0, -0.9, 0), 3.1, 0.35, 3.1, C.WOOD_D, "WoodPlanks", { name = "Batten" })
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
	add("Dummy", sub(d, 0, 0.3, 0), 3, 0.6, 3, C.WOOD_D, "WoodPlanks", { collide = true, name = "Base" })
	add("Dummy", sub(d, 0, 2.9, 0, V), 4.6, 0.5, 0.5, C.WOOD_D, "WoodPlanks", { collide = true, shape = "Cylinder", name = "Post" })
	add("Dummy", sub(d, 0, 4.2, 0), 3.2, 0.4, 0.4, C.WOOD_D, "WoodPlanks", { name = "Crossarm" })
	add("Dummy", sub(d, 0, 3.5, 0), 1.8, 2.2, 1.1, C.STRAW, "Fabric", { collide = true, name = "Sack" })
	add("Dummy", sub(d, 0, 5.1, 0), 1.2, 1.2, 1.2, C.STRAW, "Fabric", { shape = "Ball", name = "Head" })
	add("Dummy", sub(d, 0, 5.8, 0, V), 0.5, 1.3, 1.3, C.WOOD_D, "WoodPlanks", { shape = "Cylinder", name = "Cap" })
	add("Dummy", sub(d, 0, 3.5, -0.58, Y90), 0.06, 1.7, 1.7, C.TARGET_RED, "Fabric", { shape = "Cylinder", name = "TargetOuter" })
	add("Dummy", sub(d, 0, 3.5, -0.62, Y90), 0.07, 1.2, 1.2, C.TARGET_WHITE, "Fabric", { shape = "Cylinder", name = "TargetMiddle" })
	add("Dummy", sub(d, 0, 3.5, -0.66, Y90), 0.08, 0.6, 0.6, C.TARGET_RED, "Fabric", { shape = "Cylinder", name = "TargetInner" })
	add("Dummy", sub(d, 0.95, 4.1, 0), 0.12, 0.12, 1.2, C.ROPE, "Fabric", { name = "RopeA" })
	add("Dummy", sub(d, -0.95, 2.9, 0), 0.12, 0.12, 1.2, C.ROPE, "Fabric", { name = "RopeB" })
	add("Dummy", sub(d, 1.3, 0.3, 1.3), 0.3, 0.8, 0.3, C.WOOD_D, "WoodPlanks", { name = "Stake" })
	add("Dummy", sub(d, -1.3, 0.3, -1.3), 0.3, 0.8, 0.3, C.WOOD_D, "WoodPlanks", { name = "Stake" })
	add("Dummy", sub(d, 0, 3.2, 0), 3, 6.4, 3, C.STRAW, "Fabric", { query = true, transparency = 1, name = "DummyHit" })
	G.model = nil
end

local function buildRacks()
	for i, rk in RACKS do
		model("WeaponRack" .. i)
		local f = frame(rk[1], 0, rk[2])
		add("Racks", sub(f, 0, 0.15, 0), 4, 0.3, 1.2, C.WOOD_D, "WoodPlanks", { collide = true, name = "Base" })
		for _, x in { -1.85, 1.85 } do
			add("Racks", sub(f, x, 2.15, 0), 0.3, 4, 0.3, C.WOOD_D, "WoodPlanks", { name = "Post" })
		end
		for _, y in { 1.2, 3 } do
			add("Racks", sub(f, 0, y, 0), 4, 0.2, 0.2, C.WOOD_D, "WoodPlanks", { name = "Bar" })
		end
		for _, x in { -1, 0, 1 } do
			add("Racks", sub(f, x, 1.9, -0.15), 0.25, 3, 0.06, C.IRON, "Metal", { name = "Blade" })
		end
		for _, x in { -1, 1 } do
			add("Racks", sub(f, x, 3.75, -0.15), 0.2, 0.7, 0.2, C.ROPE, "Fabric", { name = "Haft" })
		end
	end
	G.model = nil
end

local function buildSign()
	model("SafeZoneSign")
	local f = frame(SIGN[1], 0, SIGN[2])
	for _, x in { -1.5, 1.5 } do
		add("Sign", sub(f, x, 2.2, 0, V), 4.4, 0.35, 0.35, C.WOOD_D, "WoodPlanks", { collide = true, shape = "Cylinder", name = "Post" })
	end
	add("Sign", sub(f, 0, 3.8, 0), 4.2, 1.8, 0.2, C.WOOD, "WoodPlanks", {
		name = "Board",
		gui = { face = "Front", lines = { "TRAINING YARD", "SAFE ZONE" }, color = { 240, 228, 200 } },
	})
	add("Sign", sub(f, 0, 4.8, 0), 4.4, 0.2, 0.3, C.GOLD, "Metal", { name = "Trim" })
	add("Sign", sub(f, 0, 2.8, 0), 4.4, 0.2, 0.3, C.GOLD, "Metal", { name = "Trim" })
	add("Sign", sub(f, 0, 5.0, 0), 4.6, 0.2, 0.6, C.WOOD_D, "WoodPlanks", { name = "Roof" })
	G.model = nil
end

local function buildSafeZone()
	G.model = nil
	add("Kerb", frame(-12, 0.6, 52), 16, 1.2, 1, jitter(C.TOWER, 4), "Granite", { collide = true, name = "Kerb" })
	add("Kerb", frame(12, 0.6, 52), 16, 1.2, 1, jitter(C.TOWER, 4), "Granite", { collide = true, name = "Kerb" })
	add("Kerb", frame(-20, 0.6, 64), 1, 1.2, 24, jitter(C.TOWER, 4), "Granite", { collide = true, name = "Kerb" })
	add("Kerb", frame(20, 0.6, 64), 1, 1.2, 24, jitter(C.TOWER, 4), "Granite", { collide = true, name = "Kerb" })
	for i, p in PADS do
		add("Pads", frame(p[1], 0.2, p[2]), 4, 0.4, 4, C.PAD, "Slate", { collide = true, name = "Pad" .. i }) -- players spawn in the town now
	end
	G.model = nil
end

local function buildRubble()
	local r = G.rng
	for i, c in RUBBLE do
		model("Rubble" .. i)
		for _ = 1, 6 do
			local a, d = r.u(0, 2 * math.pi), r.u(0, 1.6)
			local sx, sy, sz = r.u(0.8, 2.4), r.u(0.6, 1.4), r.u(0.8, 2.4)
			local m = mul(Ry(r.u(0, 360)), mul(Rx(r.u(-12, 12)), Rz(r.u(-12, 12))))
			add("Rubble", frame(c[1] + d * cos(a), sy * 0.4, c[2] + d * sin(a), m), sx, sy, sz, jitter(C.WALL_B, 8),
				"Granite", { collide = true, name = "Stone" })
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
