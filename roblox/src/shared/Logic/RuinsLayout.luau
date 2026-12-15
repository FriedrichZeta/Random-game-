-- RuinsLayout: the pure, seeded layout of the Zombie Ruins arena.
--
-- generate(seed, cfg) returns plain tables only; MapKit turns them into Instances.
-- No Roblox globals, no requires, no math.random: the same seed gives the same map
-- in Lune (tests) and in Roblox. All numbers follow the look notes
-- (docs/superpowers/specs/2026-12-15-zombie-ruins-look.md).
--
-- PartSpec  = { kind, cat, model?, name?, pos, size, rot (degrees), color {r,g,b 0-255},
--               material, shape "Block"|"Wedge"|"CornerWedge"|"Cylinder", collide,
--               decor (CanCollide/CanQuery/CanTouch/CastShadow off), transparency?,
--               reflectance?, noQuery?, tag? }
-- LightSpec = { pos, kind "point"|"spot", color, range, brightness, flicker, shadows,
--               name, mode, part (index into parts), angle?, face? }
-- FxSpec    = { pos, fire, smoke, sparks, fog, preset, name, part }
--
-- Rotations: MapKit builds CFrame.new(pos) * CFrame.Angles(rad x, rad y, rad z), so the
-- rotation matrix is Rx * Ry * Rz. Every matrix here is built and converted with that
-- convention. Axes: +X east, +Z south, ground top at y = 0. WedgePart: the full
-- rectangular face is at +Z (back), the slope runs down to -Z (front). Cylinder axis = X.

local RuinsLayout = {}

local sin, cos, rad, deg = math.sin, math.cos, math.rad, math.deg
local abs, min, max, floor, sqrt, pi = math.abs, math.min, math.max, math.floor, math.sqrt, math.pi
local atan2 = math.atan2

local function clamp(v, a, b)
	return if v < a then a elseif v > b then b else v
end

---------------------------------------------------------------------------- config

function RuinsLayout.defaultConfig()
	return {
		half = 150,
		materials = {
			"Concrete", "Slate", "Asphalt", "Brick", "CorrodedMetal", "Metal", "DiamondPlate",
			"WoodPlanks", "Wood", "Sand", "Ground", "Glass", "Fabric", "Basalt", "Cobblestone",
			"Pavement", "Sandstone", "SmoothPlastic", "Neon",
		},
		-- top faces of the ground layers (look notes §3)
		groundLayers = {
			asphalt = 0, scorch = 0.02, centre = 0.04, crack = 0.06, cobble = 0.06, paint = 0.08,
			patch = 0.10, puddle = { 0.14, 0.16, 0.18 }, plaza = 0.20, plazaCrack = 0.22,
			interior = 0.30, ash = 0.34, sidewalk = 0.6, kerb = 0.64,
		},
		counts = {
			patches = 50, paint = 60, cracks = 180, liftedSlabs = 120, potholes = 16,
			puddleParts = 60, scatter = 30, glass = 30, barrels = 24,
		},
		-- per-category ceilings (look notes §12)
		budget = {
			groundA = 446, groundB = 296, sidewalks = 284, inner = 760, facades = 600, edge = 355,
			rubble = 640, wrecks = 226, props = 101, lamps = 41, checkpoints = 40, base = 118,
			alleys = 174, fog = 5, total = 4093,
		},
		caps = { A = 130, B = 110, C = 90, D = 60, E = 40, F = 50 },
		craters = { { -62, 0 }, { 0, 60 }, { -30, -62 }, { 72, -66 } },
		-- zombie alleys: axis "z" runs north/south at x = c, axis "x" runs east/west at z = c;
		-- dir is the sign of the run away from the centre
		alleys = {
			{ name = "Z1", axis = "z", c = 35, dir = -1, lamp = true },
			{ name = "Z2", axis = "z", c = -65, dir = -1, skip = true },
			{ name = "Z3", axis = "x", c = -35, dir = 1 },
			{ name = "Z4", axis = "z", c = -35, dir = 1, lamp = true, skip = true },
			{ name = "Z5", axis = "x", c = 35, dir = -1 },
		},
		buildings = {
			{ name = "A1", type = "A", x1 = -80, x2 = -48, z1 = -84, z2 = -56, back = "W", front = "E" },
			{ name = "A2", type = "A", x1 = -54, x2 = -20, z1 = 52, z2 = 84, back = "W", front = "E" },
			{ name = "B1", type = "B", x1 = 20, x2 = 54, z1 = -84, z2 = -54, walkIn = true },
			{ name = "B2", type = "B", x1 = 20, x2 = 52, z1 = 22, z2 = 50 },
			{ name = "C1", type = "C", x1 = -46, x2 = -20, z1 = -42, z2 = -20, doors = { "E", "S" }, ember = 8 },
			{ name = "C2", type = "C", x1 = -84, x2 = -58, z1 = 20, z2 = 46, doors = { "N", "E" }, ember = 9 },
			{ name = "D1", type = "D", x1 = 58, x2 = 84, z1 = -42, z2 = -20, door = "S" },
			{ name = "E1", type = "E", x1 = 60, x2 = 84, z1 = 58, z2 = 84, corner = "NW" },
		},
		-- facade ruins (footprints from the notes; the street face is at |coord| = 102)
		facades = {
			{ name = "F1", type = "A", x1 = -132, x2 = -100, z1 = -136, z2 = -102, cone = true },
			{ name = "F2", type = "B", x1 = -48, x2 = -16, z1 = -136, z2 = -102 },
			{ name = "F3", type = "E", x1 = -8, x2 = 24, z1 = -136, z2 = -102, cone = true },
			{ name = "F4", type = "A", x1 = 56, x2 = 88, z1 = -136, z2 = -102 },
			{ name = "F5", type = "B", x1 = 102, x2 = 136, z1 = -100, z2 = -68, cone = true },
			{ name = "F6", type = "E", x1 = 102, x2 = 136, z1 = -8, z2 = 24 },
			{ name = "F7", type = "E", x1 = 102, x2 = 136, z1 = 56, z2 = 88 },
			{ name = "F8", type = "E", x1 = 16, x2 = 48, z1 = 102, z2 = 136, cone = true },
			{ name = "F9", type = "A", x1 = -88, x2 = -56, z1 = 102, z2 = 136, cone = true },
			{ name = "F10", type = "E", x1 = -136, x2 = -102, z1 = -72, z2 = -40 },
			{ name = "F11", type = "A", x1 = -136, x2 = -102, z1 = 64, z2 = 96, cone = true },
			{ name = "F12", type = "B", x1 = 102, x2 = 136, z1 = -136, z2 = -104 },
		},
		markers = {
			zombieRadius = 8, spawnRadius = 9,
			spawn = { x = 0, y = 0.7, z = 4 },
			base = { x = 0, y = 3, z = 0 },
		},
		lights = {
			fire = { 255, 138, 62 }, debris = { 255, 132, 56 }, flood = { 255, 238, 212 },
			lamp = { 196, 210, 232 }, ember = { 255, 120, 60 }, alley = { 150, 170, 200 },
		},
	}
end

---------------------------------------------------------------------------- rng

local function newRng(seed)
	local s = floor(abs(seed or 1) * 7919 + 12345) % 2147483646 + 1
	local r = {}
	function r.next()
		s = (s * 48271) % 2147483647
		return (s - 1) / 2147483646
	end
	function r.u(a, b)
		return a + (b - a) * r.next()
	end
	function r.int(a, b)
		return min(b, a + floor(r.next() * (b - a + 1)))
	end
	function r.chance(p)
		return r.next() < p
	end
	function r.pick(t)
		return t[r.int(1, #t)]
	end
	function r.sign()
		return if r.next() < 0.5 then -1 else 1
	end
	return r
end
RuinsLayout.newRng = newRng

---------------------------------------------------------------------------- matrices

local I3 = { 1, 0, 0, 0, 1, 0, 0, 0, 1 }
local function Rx(d)
	local a = rad(d)
	local c, s = cos(a), sin(a)
	return { 1, 0, 0, 0, c, -s, 0, s, c }
end
local function Ry(d)
	local a = rad(d)
	local c, s = cos(a), sin(a)
	return { c, 0, s, 0, 1, 0, -s, 0, c }
end
local function Rz(d)
	local a = rad(d)
	local c, s = cos(a), sin(a)
	return { c, -s, 0, s, c, 0, 0, 0, 1 }
end
local function mul(a, b)
	return {
		a[1] * b[1] + a[2] * b[4] + a[3] * b[7], a[1] * b[2] + a[2] * b[5] + a[3] * b[8], a[1] * b[3] + a[2] * b[6] + a[3] * b[9],
		a[4] * b[1] + a[5] * b[4] + a[6] * b[7], a[4] * b[2] + a[5] * b[5] + a[6] * b[8], a[4] * b[3] + a[5] * b[6] + a[6] * b[9],
		a[7] * b[1] + a[8] * b[4] + a[9] * b[7], a[7] * b[2] + a[8] * b[5] + a[9] * b[8], a[7] * b[3] + a[8] * b[6] + a[9] * b[9],
	}
end
local function M(...)
	local r = I3
	for _, m in { ... } do
		r = mul(r, m)
	end
	return r
end
local function app(m, x, y, z)
	return m[1] * x + m[2] * y + m[3] * z, m[4] * x + m[5] * y + m[6] * z, m[7] * x + m[8] * y + m[9] * z
end
-- Euler angles (degrees) for CFrame.Angles, i.e. m = Rx(a) * Ry(b) * Rz(c)
local function euler(m)
	local s = clamp(m[3], -1, 1)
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
local function ext(m, sx, sy, sz)
	local hx, hy, hz = sx / 2, sy / 2, sz / 2
	return abs(m[1]) * hx + abs(m[2]) * hy + abs(m[3]) * hz,
		abs(m[4]) * hx + abs(m[5]) * hy + abs(m[6]) * hz,
		abs(m[7]) * hx + abs(m[8]) * hy + abs(m[9]) * hz
end
-- yaw (degrees) that turns local +X onto the horizontal direction (ux, uz)
local function yawX(ux, uz)
	return deg(atan2(-uz, ux))
end
-- yaw (degrees) that turns local +Z onto the horizontal direction (dx, dz)
local function yawZ(dx, dz)
	return deg(atan2(dx, dz))
end
RuinsLayout.euler = euler
RuinsLayout.matrix = function(x, y, z)
	return M(Rx(x), Ry(y), Rz(z))
end

---------------------------------------------------------------------------- state

local G -- the layout being built
local R -- its rng

---------------------------------------------------------------------------- colour

local function toHsv(c)
	local r, g, b = c[1] / 255, c[2] / 255, c[3] / 255
	local mx, mn = max(r, g, b), min(r, g, b)
	local d = mx - mn
	local h = 0
	if d > 0 then
		if mx == r then
			h = ((g - b) / d) % 6
		elseif mx == g then
			h = (b - r) / d + 2
		else
			h = (r - g) / d + 4
		end
		h /= 6
	end
	return h, (if mx > 0 then d / mx else 0), mx
end
local function fromHsv(h, s, v)
	h = (h % 1) * 6
	local i = floor(h)
	local f = h - i
	local p, q, t = v * (1 - s), v * (1 - s * f), v * (1 - s * (1 - f))
	local r, g, b
	if i == 0 then
		r, g, b = v, t, p
	elseif i == 1 then
		r, g, b = q, v, p
	elseif i == 2 then
		r, g, b = p, v, t
	elseif i == 3 then
		r, g, b = p, q, v
	elseif i == 4 then
		r, g, b = t, p, v
	else
		r, g, b = v, p, q
	end
	return { clamp(r * 255, 0, 255), clamp(g * 255, 0, 255), clamp(b * 255, 0, 255) }
end
local function shade(c, vf, sf)
	local h, s, v = toHsv(c)
	return fromHsv(h, clamp(s * (sf or 1), 0, 1), clamp(v * vf, 0, 1))
end
local function jitter(c, ground)
	local h, s, v = toHsv(c)
	h += R.u(-0.006, 0.006)
	s = clamp(s * R.u(0.9, 1.1), 0, 1)
	v = clamp(v * (if ground then R.u(0.94, 1.06) else R.u(0.92, 1.08)), 0, 1)
	return fromHsv(h, s, v)
end
local function lerpC(a, b, t)
	return { a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t }
end

---------------------------------------------------------------------------- parts

local NOOPT = {}

-- Adds one part (m is a rotation matrix). Returns the part table.
local function add(kind, model, x, y, z, sx, sy, sz, m, col, mat, o)
	o = o or NOOPT
	sx, sy, sz = max(sx, 0.1), max(sy, 0.1), max(sz, 0.1)
	local c = col
	if not o.exact then
		c = jitter(c, o.ground)
	end
	if o.vMul or o.sMul then
		c = shade(c, o.vMul or 1, o.sMul)
	end
	local ex, ey, ez = ext(m, sx, sy, sz)
	if o.sootH then
		local top = clamp((y + ey) / o.sootH, 0, 1)
		c = shade(c, 1 - 0.35 * top ^ 1.5)
	end
	local decor = o.decor or max(sx, sy, sz) < 2.5
	local a, b, cz = euler(m)
	local p = {
		kind = kind,
		cat = o.cat or G.cat,
		model = model,
		name = o.name,
		pos = { x = x, y = y, z = z },
		size = { x = sx, y = sy, z = sz },
		rot = { x = a, y = b, z = cz },
		color = { r = floor(c[1] + 0.5), g = floor(c[2] + 0.5), b = floor(c[3] + 0.5) },
		material = mat,
		shape = o.shape or "Block",
		collide = (not decor) and o.collide ~= false,
		decor = decor,
		transparency = o.tr,
		reflectance = o.refl,
		noQuery = o.noQuery,
		tag = o.tag,
		drop = o.drop, -- cap-trim priority (1 soot, 2 sill, 3 cornice, 4 wedge cap)
		ext = { x = ex, y = ey, z = ez }, -- world half-extents (stripped before returning)
	}
	table.insert(G.parts, p)
	return p
end

-- Clear corridors (look notes §1) with a margin over the 4-stud rule; alley corridors
-- are appended per run.
local BASE_CORRIDORS = {
	{ -5.3, 5.3, -99.3, 99.3 },
	{ -99.3, 99.3, -5.3, 5.3 },
	{ -99.3, 99.3, -99.3, -90.7 },
	{ -99.3, 99.3, 90.7, 99.3 },
	{ -99.3, -90.7, -99.3, 99.3 },
	{ 90.7, 99.3, -99.3, 99.3 },
}

local function hitsCorridor(x1, x2, z1, z2)
	for _, c in G.corridors do
		if x2 > c[1] and x1 < c[2] and z2 > c[3] and z1 < c[4] then
			return true
		end
	end
	return false
end

local function hitsZone(x1, x2, z1, z2, pad)
	for _, p in G.zones do
		local dx = max(0, x1 - p[1], p[1] - x2)
		local dz = max(0, z1 - p[2], p[2] - z2)
		local r = p[3] + (pad or 0.3)
		if dx * dx + dz * dz < r * r then
			return true
		end
	end
	return false
end

local function inFootprint(x1, x2, z1, z2, pad)
	pad = pad or 0
	for _, b in G.footprints do
		if x2 > b[1] - pad and x1 < b[2] + pad and z2 > b[3] - pad and z1 < b[4] + pad then
			return true
		end
	end
	return false
end

-- Loose rubble and props: any piece in a clearance zone is dropped; a collidable piece
-- in a corridor is dropped; near the edge wall collidable rubble stays under 3 high
-- (look notes §5). Returns nil if dropped.
local function addLoose(kind, model, x, y, z, sx, sy, sz, m, col, mat, o)
	o = o or NOOPT
	local ex, ey, ez = ext(m, sx, sy, sz)
	if hitsZone(x - ex, x + ex, z - ez, z + ez) then
		return nil
	end
	if max(abs(x) + ex, abs(z) + ez) > 149 then
		return nil
	end
	local small = o.decor or max(sx, sy, sz) < 2.5
	if not small and o.collide ~= false then
		if hitsCorridor(x - ex, x + ex, z - ez, z + ez) then
			return nil
		end
		if max(abs(x), abs(z)) + max(ex, ez) > 126 and y + ey > 3 then
			return nil
		end
		-- the same next to the facades: their storey ledges (11-13) must stay out of a
		-- jump (7.2) from anything loose, or they lead up to the edge (look notes §7)
		if y + ey > 3 then
			for _, f in G.cfg.facades do
				if x + ex > f.x1 - 10 and x - ex < f.x2 + 10 and z + ez > f.z1 - 10 and z - ez < f.z2 + 10 then
					return nil
				end
			end
		end
	end
	if o.budget and G.counts[o.budget] then
		local c = G.counts[o.budget]
		if c.n >= c.max then
			return nil
		end
		c.n += 1
	end
	return add(kind, model, x, y, z, sx, sy, sz, m, col, mat, o)
end

local function leanM(yaw, big)
	local a = if big then R.u(0, 1.5) else R.u(1, 4)
	local phi = R.u(0, 2 * pi)
	local yj = if big then R.u(-1, 1) else R.u(-3, 3)
	return M(Ry(yaw + yj), Rx(a * cos(phi)), Rz(a * sin(phi)))
end

local function randM()
	return M(Ry(R.u(0, 360)), Rx(R.u(0, 360)), Rz(R.u(0, 360)))
end

---------------------------------------------------------------------------- small kits

local COL = {
	rebar = { 96, 58, 40 },
	beam = { 88, 62, 48 },
	concrete = { 118, 114, 108 },
	slate = { 96, 94, 92 },
	slab = { 110, 106, 102 },
	soot = { 30, 28, 27 },
	brick = { 118, 64, 48 },
	pileCore = { 88, 70, 58 },
	glass = { 90, 104, 108 },
	plank = { 92, 70, 50 },
	cloth = { 80, 74, 66 },
	puddle = { 30, 34, 40 },
	crack = { 24, 23, 23 },
}

-- An I-beam (web plus 2 flanges) centred at (x, y, z), length along local Z of m.
local function iBeam(kind, model, x, y, z, L, m, col, o)
	o = o or NOOPT
	local mat = o.mat or "CorrodedMetal"
	local adder = if o.loose then addLoose else add
	local web = adder(kind, model, x, y, z, 0.3, 1.4, L, m, col, mat, o)
	if web == nil then
		return nil
	end
	for _, sy in { 0.8, -0.8 } do
		local dx, dy, dz = app(m, 0, sy, 0)
		add(kind, model, x + dx, y + dy, z + dz, 1.2, 0.2, L, m, col, mat, o)
	end
	return web
end

-- A rebar bar from (x, y, z) along unit direction (dx, dy, dz).
local function bar(kind, model, x, y, z, dx, dy, dz, L, col, loose)
	local hl = sqrt(dx * dx + dz * dz)
	local yaw = deg(atan2(-dz, dx))
	local pitch = deg(atan2(dy, hl))
	local m = M(Ry(yaw), Rz(pitch))
	local adder = if loose then addLoose else add
	return adder(kind, model, x + dx * L / 2, y + dy * L / 2, z + dz * L / 2, L, 0.2, 0.2, m, col or COL.rebar, "CorrodedMetal", { shape = "Cylinder", decor = true })
end

-- A fringe of n rebars out of an edge: start point, edge direction (ex, ez), outward (ox, oz).
local function rebarFringe(kind, model, x, y, z, ex, ez, ox, oz, n, loose)
	for i = 1, n do
		local off = (i - (n + 1) / 2) * 0.8
		local yawJ = rad(R.u(-10, 10))
		local dx = ox * cos(yawJ) - oz * sin(yawJ)
		local dz = ox * sin(yawJ) + oz * cos(yawJ)
		local tilt = rad(R.u(3, 12)) * R.sign()
		local h = cos(tilt)
		bar(kind, model, x + ex * off, y, z + ez * off, dx * h, sin(tilt), dz * h, R.u(1.5, 4), nil, loose)
	end
end

local function soot(kind, model, x, y, z, sx, sy, yaw)
	return add(kind, model, x, y, z, sx, sy, 0.15, M(Ry(yaw), Rz(R.u(-6, 6))), COL.soot, "Slate", { decor = true, drop = 1 })
end

-- Oriented ground rectangles already placed on a layer (cracks), for overlap checks.
local function obbOverlap(a, b)
	for _, f in { a, b } do
		for _, ax in { { f.ux, f.uz }, { -f.uz, f.ux } } do
			local function span(r)
				local c = r.x * ax[1] + r.z * ax[2]
				local e = abs(r.ux * ax[1] + r.uz * ax[2]) * r.hl + abs(-r.uz * ax[1] + r.ux * ax[2]) * r.hw
				return c - e, c + e
			end
			local a1, a2 = span(a)
			local b1, b2 = span(b)
			if min(a2, b2) - max(a1, b1) <= 0.02 then
				return false
			end
		end
	end
	return true
end

local function inAlley(x1, x2, z1, z2, pad)
	for _, al in G.cfg.alleys do
		local l1, l2 = if al.axis == "z" then x1 - al.c else z1 - al.c, if al.axis == "z" then x2 - al.c else z2 - al.c
		local r1, r2 = if al.axis == "z" then z1 * al.dir else x1 * al.dir, if al.axis == "z" then z2 * al.dir else x2 * al.dir
		if r1 > r2 then
			r1, r2 = r2, r1
		end
		if l2 > -9 - pad and l1 < 9 + pad and r2 > 102 - pad then
			return true
		end
	end
	return false
end

-- A chain of crack segments on the crack layer. Segments stop short of each joint so
-- they never overlap one another; a chain ends where its next segment would cross
-- another crack or enter an alley (look notes §3: cracks are never placed in alleys).
local function crackChain(x, z, n, yTop, model)
	local a = R.u(0, 360)
	for _ = 1, n do
		if G.crackCount >= G.cfg.counts.cracks then
			return
		end
		local L = R.u(3, 9)
		local w = R.u(0.3, 0.7)
		local dx, dz = cos(rad(a)), -sin(rad(a))
		local r = { x = x + dx * L / 2, z = z + dz * L / 2, ux = dx, uz = dz, hl = L / 2 - 0.35, hw = w / 2 }
		local ex, ez = abs(dx) * r.hl + abs(dz) * r.hw, abs(dz) * r.hl + abs(dx) * r.hw
		if inAlley(r.x - ex, r.x + ex, r.z - ez, r.z + ez, 0.5) then
			return
		end
		for _, o in G.crackRects do
			if obbOverlap(r, o) then
				return
			end
		end
		table.insert(G.crackRects, r)
		add("Ground", model, r.x, yTop - 0.05, r.z, r.hl * 2, 0.1, w, Ry(a), COL.crack, "Basalt", { decor = true, ground = true, cat = "groundA" })
		x += dx * L
		z += dz * L
		a += R.u(15, 35) * R.sign()
		G.crackCount += 1
	end
end

local function puddle(x, z, model, n, cat)
	n = n or R.int(1, 3)
	local L = G.cfg.groundLayers.puddle
	-- puddles of one site step up a layer each; two sites never overlap (z-fighting)
	local reach = 4.5 + (if n > 1 then 2.9 else 0)
	for _, q in G.puddleSites do
		if (q[1] - x) ^ 2 + (q[2] - z) ^ 2 < (q[3] + reach + 0.2) ^ 2 then
			return
		end
	end
	table.insert(G.puddleSites, { x, z, reach })
	for i = 1, n do
		if G.puddleParts >= G.cfg.counts.puddleParts then
			return
		end
		local d = R.u(3, 9) * (if i > 1 then 0.7 else 1)
		local ox, oz = (if i > 1 then R.u(-2, 2) else 0), (if i > 1 then R.u(-2, 2) else 0)
		add("Ground", model, x + ox, L[i] - 0.05, z + oz, 0.1, d, d, Rz(90), COL.puddle, "SmoothPlastic", { shape = "Cylinder", decor = true, refl = 0.3, exact = true, cat = cat or "groundB" })
		G.puddleParts += 1
	end
end

-- Concrete chunk (look notes §5). s = typical size.
local function chunk(kind, model, x, z, s, o)
	o = o or NOOPT
	local sx = s * R.u(0.75, 1.25)
	local sy = clamp(s * R.u(0.5, 1.0), sx / 2, sx * 2)
	local sz = clamp(s * R.u(0.6, 1.2), sx / 2, sx * 2)
	sx, sy, sz = clamp(sx, 1, 3.5), clamp(sy, 1, 3.5), clamp(sz, 1, 3.5)
	local roll = R.next()
	local shape = if roll < 0.6 then "Block" elseif roll < 0.9 then "Wedge" else "CornerWedge"
	local m, y
	if max(sx, sy, sz) < 1.5 then
		m = randM()
		local _, ey = ext(m, sx, sy, sz)
		y = ey * 0.5
	else
		m = M(Ry(R.u(0, 360)), Rx(R.u(5, 35) * R.sign()), Rz(R.u(5, 35) * R.sign()))
		local _, ey = ext(m, sx, sy, sz)
		y = ey * (1 - 2 * R.u(0.25, 0.4))
	end
	local slate = R.chance(0.25)
	local col = if slate then COL.slate else COL.concrete
	col = shade(col, R.u(0.9, 1.1))
	return addLoose(kind, model, x, y, z, sx, sy, sz, m, col, if slate then "Slate" else "Concrete", { shape = shape, budget = o.budget })
end

local function brickPile(kind, model, x, z, yaw, w, h)
	w = w or R.u(4, 8)
	h = h or R.u(1.5, 3)
	local d = h / math.tan(rad(R.u(26, 34)))
	local any = false
	for _, sgn in { 1, -1 } do
		local m = Ry(yaw + (if sgn < 0 then 180 else 0))
		local ox, _, oz = app(m, 0, 0, -d / 2)
		if addLoose(kind, model, x + ox, h / 2 - 0.05, z + oz, w, h, d, m, COL.pileCore, "Ground", { shape = "Wedge" }) then
			any = true
		end
	end
	if not any then
		return
	end
	for _ = 1, 6 do
		local u, v = R.u(-w / 2, w / 2), R.u(-d, d)
		local ox, _, oz = app(Ry(yaw), u, 0, v)
		local yy = h * (1 - abs(v) / d) * 0.8 + 0.3
		addLoose(kind, model, x + ox, yy, z + oz, R.u(1, 2), R.u(0.6, 1), R.u(0.8, 1.4), M(Ry(R.u(0, 360)), Rx(R.u(-25, 25))), COL.brick, "Brick")
	end
end

local function brokenSlab(kind, model, x, z, yaw)
	local L, t, w = R.u(4, 10), R.u(0.8, 1.4), R.u(3, 7)
	local tilt = R.u(8, 35)
	local m = M(Ry(yaw), Rz(tilt))
	local _, ey = ext(m, L, t, w)
	local slab = addLoose(kind, model, x, ey - 0.5, z, L, t, w, m, COL.slab, "Concrete")
	if slab then
		-- 2 rebar out of the high (broken) edge
		local hx, hy, hz = app(m, L / 2, 0, 0)
		local ox, _, oz = app(Ry(yaw), 1, 0, 0)
		local zx, _, zz = app(Ry(yaw), 0, 0, 1)
		rebarFringe(kind, model, x + hx, ey - 0.5 + hy, z + hz, zx, zz, ox, oz, 2, true)
	end
end

local function rubbleBeam(kind, model, x, z, yaw)
	local L = R.u(8, 18)
	local leaning = R.chance(0.3)
	local tilt = if leaning then R.u(25, 50) else R.u(3, 15)
	local m = M(Ry(yaw), Rx(tilt))
	local metal = R.chance(0.3)
	local _, ey = ext(m, 1.2, 1.8, L)
	iBeam(kind, model, x, ey * 0.8, z, L, m, if metal then { 70, 66, 62 } else { 86, 60, 46 }, { loose = true, mat = if metal then "Metal" else "CorrodedMetal" })
end

local function rebarBundle(kind, model, x, z, n)
	local yaw0 = R.u(0, 360)
	for _ = 1, n do
		local a = rad(yaw0 + R.u(-12, 12))
		bar(kind, model, x, 0.15, z, cos(a), R.u(0.02, 0.2), -sin(a), R.u(2, 6), { 94, 56, 38 }, true)
	end
end

local function glassShard(model, x, z)
	if G.glass >= G.cfg.counts.glass then
		return
	end
	if addLoose("Rubble", model, x, 0.12, z, R.u(0.3, 1.2), 0.1, R.u(0.3, 0.9), M(Ry(R.u(0, 360)), Rx(R.u(2, 10))), COL.glass, "Glass", { shape = "Wedge", decor = true, tr = 0.35, refl = 0.25, cat = "rubble" }) then
		G.glass += 1
	end
end

local function cloth(model, x, z)
	return addLoose("Rubble", model, x, 0.1, z, R.u(1, 2), 0.1, R.u(1, 2), M(Ry(R.u(0, 360)), Rx(R.u(2, 4))), COL.cloth, "Fabric", { decor = true })
end

-- A collapse cone (22 parts before clipping): 1 brick pile, 1 slab with 2 rebar,
-- 1 I-beam and 8 chunks, running out from (x, z) toward dirDeg (yaw of +X), length L.
local function cone(model, x, z, dirDeg, L)
	local saved = G.cat
	G.cat = "rubble"
	G.cones += 1
	local spread = 35
	local function at(r, off)
		local a = rad(dirDeg + off)
		return x + cos(a) * r, z - sin(a) * r
	end
	-- clip: stop at the first corridor edge or clearance zone along the axis
	local reach = L
	for r = 0, L, 0.5 do
		local px, pz = at(r, 0)
		if hitsCorridor(px - 1, px + 1, pz - 1, pz + 1) or hitsZone(px - 1, px + 1, pz - 1, pz + 1) then
			reach = r
			break
		end
	end
	if reach >= 3 then
		local px, pz = at(R.u(0.25, 0.45) * reach, R.u(-spread, spread) * 0.5)
		brickPile("Rubble", model, px, pz, dirDeg + R.u(-30, 30), R.u(4, 7), R.u(1.5, 2.6))
		local sx, sz = at(R.u(0.3, 0.6) * reach, R.u(-spread, spread))
		brokenSlab("Rubble", model, sx, sz, dirDeg + R.u(-40, 40))
		local bx, bz = at(R.u(0.3, 0.6) * reach, R.u(-spread, spread))
		rubbleBeam("Rubble", model, bx, bz, dirDeg + R.u(-50, 50))
		for _ = 1, 8 do
			local r = reach * (1 - sqrt(1 - R.next()))
			local cx, cz = at(r, R.u(-spread, spread))
			local t = r / reach
			chunk("Rubble", model, cx, cz, (1 - t) * R.u(1.5, 3.5) + t * R.u(1.0, 1.5))
		end
	end
	G.cat = saved
end

-- 3 chunks within 1.5 of a standing wall face (outer-face start, along u, outward n).
local function skirt(model, ox, oz, ux, uz, nx, nz, L, n)
	local saved = G.cat
	G.cat = "rubble"
	for i = 1, n or 3 do
		local s = L * (i - 0.5) / (n or 3) + R.u(-2, 2)
		local d = R.u(0.4, 1.5)
		chunk("Rubble", model, ox + ux * s + nx * d, oz + uz * s + nz * d, R.u(1, 2.2))
	end
	G.cat = saved
end

---------------------------------------------------------------------------- ground

local STREETS = {
	{ -10, 10, -88, -20 }, { -10, 10, 20, 88 }, { -88, -20, -10, 10 }, { 20, 88, -10, 10 },
	{ -102, 102, -102, -88 }, { -102, 102, 88, 102 }, { -102, -88, -88, 88 }, { 88, 102, -88, 88 },
}

local function streetPoint()
	local total = 0
	for _, s in STREETS do
		total += (s[2] - s[1]) * (s[4] - s[3])
	end
	local pickA = R.u(0, total)
	for _, s in STREETS do
		local a = (s[2] - s[1]) * (s[4] - s[3])
		if pickA <= a then
			return R.u(s[1], s[2]), R.u(s[3], s[4])
		end
		pickA -= a
	end
	local s = STREETS[1]
	return R.u(s[1], s[2]), R.u(s[3], s[4])
end

-- a point in an open lot inside the city blocks (not on buildings or sidewalks)
local function lotPoint(pad)
	for _ = 1, 60 do
		local x = R.u(16, 82) * R.sign()
		local z = R.u(16, 82) * R.sign()
		if not inFootprint(x - pad, x + pad, z - pad, z + pad, 1) then
			return x, z
		end
	end
	return nil
end

-- a point in a rubble yard on the belt (102..134), off the facades and alleys
local function yardPoint(pad)
	for _ = 1, 80 do
		local s = R.u(-132, 132)
		local d = R.u(104, 133)
		local side = R.int(1, 4)
		local x, z
		if side == 1 then
			x, z = s, -d
		elseif side == 2 then
			x, z = s, d
		elseif side == 3 then
			x, z = -d, s
		else
			x, z = d, s
		end
		local ok = not inFootprint(x - pad, x + pad, z - pad, z + pad, 1)
		for _, al in G.cfg.alleys do
			local lat = if al.axis == "z" then x - al.c else z - al.c
			local run = if al.axis == "z" then z * al.dir else x * al.dir
			if abs(lat) < 12 + pad and run > 100 then
				ok = false
			end
		end
		if ok then
			return x, z
		end
	end
	return nil
end

local function onSidewalkOrBuilding(x1, x2, z1, z2)
	if inFootprint(x1, x2, z1, z2, 0.5) then
		return true
	end
	local function band(a1, a2, b1, b2)
		return x2 > a1 and x1 < a2 and z2 > b1 and z1 < b2
	end
	if band(9.5, 14.5, -88, 88) or band(-14.5, -9.5, -88, 88) or band(-88, 88, 9.5, 14.5) or band(-88, 88, -14.5, -9.5) then
		return true
	end
	-- the ring's inner sidewalk 84..88
	local o1 = max(abs(x1), abs(z1), abs(x2), abs(z2))
	local i1 = max(min(abs(x1), abs(x2)), min(abs(z1), abs(z2)))
	return o1 > 83.5 and i1 < 88.5
end

local function nearCrater(x, z, r)
	for _, c in G.cfg.craters do
		local dx, dz = x - c[1], z - c[2]
		if dx * dx + dz * dz < r * r then
			return true
		end
	end
	return false
end

local function buildGround()
	local L = G.cfg.groundLayers
	local C = G.cfg.counts
	G.cat = "groundA"
	for i = 0, 5 do
		for j = 0, 5 do
			add("Ground", nil, -125 + i * 50, -1, -125 + j * 50, 50, 2, 50, I3, { 67, 64, 64 }, "Asphalt", { ground = true, name = "Asphalt" })
		end
	end

	-- repair patches, never overlapping each other
	local placed = {}
	local function free(x1, x2, z1, z2)
		for _, r in placed do
			if x2 > r[1] and x1 < r[2] and z2 > r[3] and z1 < r[4] then
				return false
			end
		end
		return true
	end
	local n = 0
	for _ = 1, C.patches * 8 do
		if n >= C.patches then
			break
		end
		local x, z = streetPoint()
		local a, b = R.u(4, 14), R.u(3, 9)
		local yaw = (if R.chance(0.5) then 0 else 90) + R.u(-4, 4)
		local m = Ry(yaw)
		local ex, _, ez = ext(m, a, 0.2, b)
		if free(x - ex, x + ex, z - ez, z + ez) and not onSidewalkOrBuilding(x - ex, x + ex, z - ez, z + ez) and not nearCrater(x, z, 15) then
			table.insert(placed, { x - ex, x + ex, z - ez, z + ez })
			local col = if R.chance(0.6) then { 78, 76, 74 } else { 50, 49, 50 }
			add("Ground", nil, x, L.patch - 0.1, z, a, 0.2, b, m, col, "Asphalt", { ground = true, decor = true })
			n += 1
		end
	end

	-- faded road paint: 0.6 x 4 dashes, 8 gap, on the avenue and ring centre lines
	local dashes = 0
	local function dashLine(x1, z1, x2, z2)
		local len = sqrt((x2 - x1) ^ 2 + (z2 - z1) ^ 2)
		local ux, uz = (x2 - x1) / len, (z2 - z1) / len
		local s = 2
		while s + 4 <= len and dashes < C.paint do
			if not R.chance(0.4) then
				local dl = if R.chance(0.2) then R.u(1.5, 3) else 4
				local cx, cz = x1 + ux * (s + dl / 2), z1 + uz * (s + dl / 2)
				if not nearCrater(cx, cz, 10) then
					local col = shade({ 168, 156, 112 }, R.u(0.75, 1.0))
					add("Ground", nil, cx, L.paint - 0.05, cz, dl, 0.1, 0.6, Ry(yawX(ux, uz)), col, "Concrete", { ground = true, decor = true })
					dashes += 1
				end
			end
			s += 12
		end
	end
	dashLine(0, -22, 0, -86)
	dashLine(-92, 95, 92, 95)
	dashLine(22, 0, 86, 0)
	dashLine(-95, -92, -95, 92)
	dashLine(0, 22, 0, 86)
	dashLine(-92, -95, 92, -95)
	dashLine(-22, 0, -86, 0)
	dashLine(95, -92, 95, 92)

	-- craters (27 parts each); rims are non-collidable
	G.cat = "groundB"
	for _, c in G.cfg.craters do
		local cx, cz = c[1], c[2]
		local sd = R.u(18, 22)
		add("Ground", nil, cx, L.scorch - 0.05, cz, 0.1, sd, sd, Rz(90), { 36, 33, 31 }, "Basalt", { decor = true, ground = true })
		local d = R.u(10, 14)
		add("Ground", nil, cx, L.centre - 0.05, cz, 0.1, d, d, Rz(90), { 30, 28, 27 }, "Slate", { decor = true, ground = true })
		puddle(cx, cz, nil, 1)
		for k = 1, 12 do
			local a = (k - 1) * 30 + R.u(-6, 6)
			local r = R.u(6, 8)
			local ox, oz = cos(rad(a)), -sin(rad(a))
			local h = R.u(0.8, 1.4)
			local w = R.u(3, 4)
			local px, pz = cx + ox * r, cz + oz * r
			-- inner wedge: high edge (+Z) on the ridge, slope down to the centre
			add("Ground", nil, px - ox * 1.25, h / 2, pz - oz * 1.25, w, h, 2.5, Ry(yawZ(ox, oz)), { 74, 71, 66 }, "Asphalt", { shape = "Wedge", ground = true, decor = true })
			add("Ground", nil, px + ox * 1.25, h / 2, pz + oz * 1.25, w, h, 2.5, Ry(yawZ(-ox, -oz)), { 74, 64, 54 }, "Ground", { shape = "Wedge", ground = true, decor = true })
		end
	end

	-- potholes (8 parts each), never inside a corridor
	n = 0
	for _ = 1, 600 do
		if n >= C.potholes then
			break
		end
		local x, z
		if R.chance(0.6) then
			x, z = streetPoint()
		else
			x, z = lotPoint(4)
		end
		local d = R.u(3, 6)
		local r = d / 2 + 1.2
		if x and not hitsCorridor(x - d / 2, x + d / 2, z - d / 2, z + d / 2) and free(x - r, x + r, z - r, z + r)
			and not onSidewalkOrBuilding(x - r, x + r, z - r, z + r) and not nearCrater(x, z, 14) then
			table.insert(placed, { x - r, x + r, z - r, z + r })
			add("Ground", nil, x, L.centre - 0.05, z, 0.1, d, d, Rz(90), { 22, 21, 21 }, "Basalt", { decor = true, ground = true })
			for k = 1, 6 do
				local a = (k - 1) * 60 + R.u(-15, 15)
				local px, pz = x + cos(rad(a)) * d / 2, z - sin(rad(a)) * d / 2
				local yaw = yawZ(x - px, z - pz) + R.u(-15, 15)
				local h = R.u(0.25, 0.45)
				add("Ground", nil, px, h / 2 - 0.05, pz, R.u(0.8, 1.4), h, R.u(0.6, 1.0), Ry(yaw), { 78, 75, 72 }, "Asphalt", { shape = "Wedge", ground = true, decor = true })
			end
			if R.chance(0.6) then
				puddle(x, z, nil, 1)
			end
			n += 1
		end
	end

	-- lifted (cracked) slabs: every point below 0.7; collidable only if over 6 long
	G.cat = "groundA"
	n = 0
	for _ = 1, C.liftedSlabs * 8 do
		if n >= C.liftedSlabs then
			break
		end
		local x, z
		if R.chance(0.65) then
			x, z = streetPoint()
		else
			x, z = lotPoint(4)
		end
		if x then
			local a, b = R.u(5, 12), R.u(4, 10)
			local yaw = R.u(0, 360)
			-- pitch about the slab's X axis lifts one b-edge; keep its top under 0.7
			local maxPitch = deg(math.asin(clamp(0.3 / (b / 2), 0, 1)))
			local pitch = clamp(R.u(2, 6), 2, max(2, maxPitch))
			local m = M(Ry(yaw), Rx(pitch))
			local ex, ey, ez = ext(m, a, 0.6, b)
			local big = max(a, b) > 6
			local yc = min(0.08, 0.68 - ey)
			if free(x - ex, x + ex, z - ez, z + ez) and not onSidewalkOrBuilding(x - ex, x + ex, z - ez, z + ez)
				and not nearCrater(x, z, 14) and not (big and hitsCorridor(x - ex, x + ex, z - ez, z + ez))
				and not hitsZone(x - ex, x + ex, z - ez, z + ez) then
				table.insert(placed, { x - ex, x + ex, z - ez, z + ez })
				local col = shade({ 74, 71, 68 }, R.u(0.92, 1.08))
				add("Ground", nil, x, yc, z, a, 0.6, b, m, col, "Asphalt", { ground = true, collide = big, decor = not big })
				n += 1
				-- a crack chain off the lifted edge of every other slab
				if n % 2 == 0 then
					local lx, _, lz = app(Ry(yaw), 0, 0, b / 2 + 0.4)
					crackChain(x + lx, z + lz, 2, L.crack)
				end
			end
		end
	end

	-- crack chains: dense around the craters, then over the streets
	for _, c in G.cfg.craters do
		for _ = 1, 3 do
			local a = rad(R.u(0, 360))
			crackChain(c[1] + cos(a) * 9, c[2] - sin(a) * 9, R.int(3, 5), L.crack)
		end
	end
	for _ = 1, 600 do
		if G.crackCount >= C.cracks then
			break
		end
		local x, z = streetPoint()
		if not onSidewalkOrBuilding(x - 1, x + 1, z - 1, z + 1) and not nearCrater(x, z, 12) then
			crackChain(x, z, R.int(3, 6), L.crack)
		end
	end

	-- puddles at kerb edges, up to the puddle budget (alleys keep 10 parts)
	for _ = 1, 300 do
		if G.puddleParts >= C.puddleParts - 10 then
			break
		end
		local x, z = streetPoint()
		if not onSidewalkOrBuilding(x - 5, x + 5, z - 5, z + 5) and not nearCrater(x, z, 14) then
			puddle(x, z, nil, R.int(1, 2))
		end
	end
end

-- Sidewalk runs: slabs 4 x 0.6 x 8 and kerbs 0.8 x 0.64 x 8 on the road side.
local function sidewalkRun(x1, z1, x2, z2, roadX, roadZ)
	local L = G.cfg.groundLayers
	local len = sqrt((x2 - x1) ^ 2 + (z2 - z1) ^ 2)
	local ux, uz = (x2 - x1) / len, (z2 - z1) / len
	local yaw = yawX(ux, uz)
	local count = max(1, floor(len / 8.1 + 0.5))
	local step = len / count
	for i = 0, count - 1 do
		local s = (i + 0.5) * step
		local cx, cz = x1 + ux * s, z1 + uz * s
		local sink = R.chance(0.1)
		local tilt = if sink then 4 else R.u(0, 2)
		local m = M(Ry(yaw), Rx(tilt * R.sign()))
		add("Ground", nil, cx, L.sidewalk - 0.3 - (if sink then 0.2 else 0), cz, step - 0.1, 0.6, 4, m, { 130, 126, 120 }, "Pavement", { ground = true })
		-- kerb, 0.4 into the road side of the 4-wide slab
		local kx, kz = cx + roadX * 2.4, cz + roadZ * 2.4
		local skip = false
		for _, w in G.kerbGaps do
			if abs(kx - w[1]) < w[3] and abs(kz - w[2]) < w[3] then
				skip = true
			end
		end
		if not skip then
			local roll = R.next()
			local col = { 148, 144, 136 }
			if roll < 0.2 then
				local cs = R.u(1, 1.5)
				add("Ground", nil, kx + roadX * 0.9, cs * 0.3, kz + roadZ * 0.9, cs, cs * 0.8, cs, randM(), col, "Concrete")
			elseif roll < 0.35 then
				add("Ground", nil, kx + roadX * 0.3, L.kerb - 0.32 - 0.2, kz + roadZ * 0.3, step - 0.1, 0.64, 0.8, Ry(yaw + R.u(6, 18) * R.sign()), col, "Concrete", { ground = true })
			else
				add("Ground", nil, kx, L.kerb - 0.32, kz, step - 0.1, 0.64, 0.8, Ry(yaw), col, "Concrete", { ground = true })
			end
		end
	end
end

local function buildSidewalks()
	G.cat = "sidewalks"
	for _, s in { -1, 1 } do
		for _, side in { -1, 1 } do
			sidewalkRun(side * 12, s * 20, side * 12, s * 88, -side, 0)
			sidewalkRun(s * 20, side * 12, s * 88, side * 12, 0, -side)
		end
	end
	-- the ring's inner sidewalk (centre 86), minus the avenue mouths
	for _, s in { -1, 1 } do
		for _, side in { -1, 1 } do
			sidewalkRun(side * 14, s * 86, side * 88, s * 86, 0, s)
			sidewalkRun(s * 86, side * 14, s * 86, side * 84, s, 0)
		end
	end
end

---------------------------------------------------------------------------- buildings

local A_BRICKS = { { 104, 56, 44 }, { 118, 62, 46 }, { 138, 82, 62 } }

-- A wall frame: outer-face start (ox, oz), along (ux, uz), outward normal (nx, nz).
local function frame(ox, oz, ux, uz, nx, nz)
	return { ox = ox, oz = oz, ux = ux, uz = uz, nx = nx, nz = nz, yaw = yawX(ux, uz) }
end
local function fpos(f, s, t)
	-- s along the wall, t inward from the outer face
	return f.ox + f.ux * s - f.nx * t, f.oz + f.uz * s - f.nz * t
end

-- Storey limit from the collapse bite: storey k is gone where k >= 1 + floor(d / 8).
local function biteLimit(b, f, s, S)
	if not b.corner then
		return S
	end
	local dx, dz = b.corner[1] - f.ox, b.corner[2] - f.oz
	if abs(dx * f.nx + dz * f.nz) > 0.6 then
		return S
	end
	local px, pz = fpos(f, s, 0)
	local d = abs((px - b.corner[1]) * f.ux + (pz - b.corner[2]) * f.uz)
	return min(S, 1 + floor(d / 8))
end

-- A windowed masonry wall (piers, under-sill panels, lintels) with broken tops and the
-- collapse bite. Piers are one part per column. opts: thick, storeys, H, y0, doors,
-- color(), mat, minTop, sillCol (front only), corniceCol, baseCol, ownsCorners.
local function windowWall(b, f, L, opts)
	local thick = opts.thick or 2
	local S, H, y0 = opts.storeys, opts.H, opts.y0 or 0
	local nb = max(1, floor((L - 4) / 8))
	local pw = (L - 4 * nb) / (nb + 1)
	local full = y0 + S * H
	local colorOf, mat = opts.color, opts.mat
	local model, kind = b.model, "Buildings"
	local sootH = b.sootH
	local tops = {}
	for i = 0, nb do
		local cut = 2 * R.int(0, 5)
		local top = max(full - cut, opts.minTop or 0)
		top = min(top, y0 + biteLimit(b, f, i * (pw + 4) + pw / 2, S) * H)
		if i > 0 and abs(top - tops[i - 1]) < 0.5 then
			top -= R.u(1, 2)
		end
		tops[i] = top
	end
	local lowest = full
	for i = 0, nb do
		lowest = min(lowest, tops[i])
	end
	b.lowestTop = min(b.lowestTop or full, lowest)

	for i = 0, nb do
		local sc = i * (pw + 4) + pw / 2
		local bottom = y0 + (if opts.doors and opts.doors[i] then 9 else 0)
		local top = tops[i]
		if top - bottom > 0.6 then
			local h = top - bottom
			local px, pz = fpos(f, sc, thick / 2)
			add(kind, model, px, bottom + h / 2, pz, pw, h, thick, leanM(f.yaw, h > 10), colorOf(), mat, { sootH = sootH, tag = "wall" })
			if top < full - 0.5 and R.chance(0.4) then
				local ch = R.u(1.5, 3)
				local away = R.sign()
				if b.corner then
					local cx, cz = fpos(f, sc, 0)
					away = if ((cx - b.corner[1]) * f.ux + (cz - b.corner[2]) * f.uz) >= 0 then 1 else -1
				end
				add(kind, model, px, top + ch / 2 - 0.05, pz, thick, ch, pw, Ry(yawZ(f.ux * away, f.uz * away)), colorOf(), mat, { shape = "Wedge", sootH = sootH, drop = 4 })
			end
			if (i == 0 or i == nb) and top < full - 0.5 and opts.ownsCorners then
				local cs = R.u(2, 3)
				add(kind, model, px, top + cs / 2 - 0.05, pz, cs, cs, cs, Ry(f.yaw + R.int(0, 3) * 90), colorOf(), mat, { shape = "CornerWedge", sootH = sootH })
			end
		end
	end
	for j = 0, nb - 1 do
		local sc = j * (pw + 4) + pw + 2
		local colTop = min(tops[j], tops[j + 1])
		local isDoor = opts.doors and (opts.doors[j] or opts.doors[j + 1])
		local px, pz = fpos(f, sc, thick / 2)
		for k = 0, S - 1 do
			local yb = y0 + k * H
			local ground = k == 0
			if not (ground and isDoor) and colTop >= yb + 3.5 then
				add(kind, model, px, yb + 1.75, pz, 4, 3.5, thick, leanM(f.yaw, false), colorOf(), mat, { sootH = sootH, tag = "wall" })
				if opts.sillCol and k >= 1 then
					add(kind, model, px, yb + 3.5, pz, 4.4, 0.6, thick + 0.4, Ry(f.yaw + R.u(-2, 2)), opts.sillCol, "Concrete", { sootH = sootH, drop = 2 })
				end
			end
			local lb = if ground and isDoor then yb + 9 else yb + 8.5
			local lt = min(yb + H, colTop)
			if lt - lb > 1 then
				add(kind, model, px, (lb + lt) / 2, pz, 4, lt - lb, thick, leanM(f.yaw, false), colorOf(), mat, { sootH = sootH, tag = "wall" })
				if not (ground and isDoor) and (k == S - 1 or R.chance(0.3)) then
					local sh = R.u(2, 3.2)
					local sx, sz = fpos(f, sc, -0.155)
					soot(kind, model, sx, yb + 8.5 + sh / 2 - 0.4, sz, 4.6, sh, f.yaw)
				end
			end
		end
	end
	if opts.corniceCol then
		for k = 1, S - 1 do
			local y = y0 + k * H
			local seg = 0
			while seg < L - 0.1 do
				local segL = min(16, L - seg)
				local ok = true
				for i = 0, nb do
					local ps = i * (pw + 4)
					if ps + pw > seg and ps < seg + segL and tops[i] < y + 0.8 then
						ok = false
					end
				end
				if ok and not R.chance(0.4) then
					local cx, cz = fpos(f, seg + segL / 2, 0)
					add(kind, model, cx, y + 0.4, cz, segL, 0.8, 0.6, Ry(f.yaw), opts.corniceCol, "Concrete", { sootH = sootH, drop = 3 })
				end
				seg += segL
			end
		end
	end
	if opts.baseCol then
		local px, pz = fpos(f, L / 2, thick / 2)
		add(kind, model, px, y0 + 1, pz, L, 2, thick + 0.4, Ry(f.yaw), opts.baseCol, "Concrete", { sootH = sootH })
	end
	return tops
end

-- A back face: one solid slab per storey with a broken top.
local function solidWall(b, f, L, thick, S, H, colorOf, mat, minTop)
	for k = 0, S - 1 do
		if k < biteLimit(b, f, L / 2, S) then
			local h = H
			if k == S - 1 then
				h = max(H - 2 * R.int(0, 5), (minTop or 0) - k * H)
			end
			local px, pz = fpos(f, L / 2, thick / 2)
			add("Buildings", b.model, px, k * H + h / 2, pz, L, h, thick, leanM(f.yaw, h > 10), colorOf(), mat, { sootH = b.sootH, tag = "wall" })
			if k == S - 1 and h < H then
				local ch = R.u(1.5, 3)
				local cx, cz = fpos(f, L * R.u(0.2, 0.8), thick / 2)
				add("Buildings", b.model, cx, k * H + h + ch / 2 - 0.05, cz, thick, ch, 4, Ry(f.yaw + 90 * R.sign()), colorOf(), mat, { shape = "Wedge", sootH = b.sootH, drop = 4 })
			end
		end
	end
end

local function wallFrames(b)
	local x1, x2, z1, z2 = b.x1, b.x2, b.z1, b.z2
	return {
		N = { frame(x1, z1, 1, 0, 0, -1), x2 - x1, 2 },
		S = { frame(x2, z2, -1, 0, 0, 1), x2 - x1, 2 },
		W = { frame(x1 - 0.025, z2 - 1.8, 0, -1, -1, 0), (z2 - z1) - 3.6, 1.95 },
		E = { frame(x2 + 0.025, z1 + 1.8, 0, 1, 1, 0), (z2 - z1) - 3.6, 1.95 },
	}
end

local function cornerPoint(b, which)
	local x = if string.find(which, "W") then b.x1 else b.x2
	local z = if string.find(which, "N") then b.z1 else b.z2
	return { x, z }
end

-- Floor slab with its top at yTop, minus the collapse notch from the corner.
local function floorSlab(b, yTop, notch, col, thick, inset)
	inset = inset or 2
	local x1, x2, z1, z2 = b.x1 + inset, b.x2 - inset, b.z1 + inset, b.z2 - inset
	local rects = {}
	if b.corner and notch > 0 then
		local cx, cz = b.corner[1], b.corner[2]
		local nx1 = if cx == b.x1 then x1 else b.x2 - notch
		local nx2 = if cx == b.x1 then b.x1 + notch else x2
		local nz1 = if cz == b.z1 then z1 else b.z2 - notch
		local nz2 = if cz == b.z1 then b.z1 + notch else z2
		if cz == b.z1 then
			table.insert(rects, { x1, x2, nz2, z2 })
		else
			table.insert(rects, { x1, x2, z1, nz1 })
		end
		if cx == b.x1 then
			table.insert(rects, { nx2, x2, nz1, nz2 })
		else
			table.insert(rects, { x1, nx1, nz1, nz2 })
		end
	else
		table.insert(rects, { x1, x2, z1, z2 })
	end
	for _, r in rects do
		local w, d = r[2] - r[1], r[4] - r[3]
		if w > 1 and d > 1 then
			add("Buildings", b.model, (r[1] + r[2]) / 2, yTop - thick / 2, (r[3] + r[4]) / 2, w, thick, d, Ry(R.u(-0.3, 0.3)), col, "Concrete", { sootH = b.sootH })
		end
	end
end

-- The hanging slab and exposed steel at the collapse notch with its top at yTop.
local function collapseEdge(b, yTop, notch, slabCol, beams, rebars)
	if not b.corner or notch <= 0 then
		return
	end
	local cx, cz = b.corner[1], b.corner[2]
	local sxi = if cx == b.x1 then 1 else -1
	local szi = if cz == b.z1 then 1 else -1
	local hx = cx + sxi * notch
	local W = min(R.u(12, 20), notch + 2)
	local D = min(R.u(8, 12), notch)
	local zc = cz + szi * (2 + W / 2)
	local m = Rz(sxi * R.u(14, 28))
	local dx, dy = app(m, -sxi * D / 2, 0, 0)
	add("Buildings", b.model, hx + dx, yTop - 0.6 + dy, zc, D, 1.2, W, m, slabCol, "Concrete", { sootH = b.sootH })
	local hz = cz + szi * notch
	for i = 1, beams or 2 do
		local L = R.u(4, 9)
		local bx = cx + sxi * (notch * (i / 3))
		local mb = M(Ry(yawZ(0, -szi)), Rx(R.u(5, 20)))
		local ox, oy, oz = app(mb, 0, 0, L / 2)
		iBeam("Buildings", b.model, bx + ox, yTop - 1.4 + oy, hz + oz, L, mb, COL.beam)
	end
	rebarFringe("Buildings", b.model, hx, yTop - 0.6, cz + szi * (2 + W / 2), 0, 1, -sxi, 0, rebars or 5)
end

local function voidBox(b, top)
	if top <= 1.5 then
		return
	end
	add("Buildings", b.model, (b.x1 + b.x2) / 2, top / 2, (b.z1 + b.z2) / 2, b.x2 - b.x1 - 5, top, b.z2 - b.z1 - 5, I3, { 16, 15, 15 }, "Basalt", { exact = true })
end

local function interiorFloor(b, col, top)
	add("Buildings", b.model, (b.x1 + b.x2) / 2, top / 2, (b.z1 + b.z2) / 2, b.x2 - b.x1 - 3.95, top, b.z2 - b.z1 - 3.95, I3, col or { 84, 80, 76 }, "Concrete", { ground = true })
end

local function coneFromCorner(b, height)
	local cx, cz = b.corner[1], b.corner[2]
	local ox = if cx == b.x1 then -1 else 1
	local oz = if cz == b.z1 then -1 else 1
	local dir = deg(atan2(-oz, ox))
	local L = clamp(height * R.u(0.6, 1.0), 8, 24)
	cone(b.model .. "Cone", cx + ox * 1.5, cz + oz * 1.5, dir, L)
end

local function skirtFaces(b, faces)
	for _, key in faces do
		local w = wallFrames(b)[key]
		local f = w[1]
		skirt(b.model .. "Skirt", f.ox, f.oz, f.ux, f.uz, f.nx, f.nz, w[2])
	end
end

local function buildTypeA(b)
	local S = 3
	b.sootH = S * 12
	local opts = {
		storeys = S, H = 12, mat = "Brick",
		color = function()
			return R.pick(A_BRICKS)
		end,
		corniceCol = { 140, 134, 124 }, baseCol = { 92, 88, 84 },
	}
	local visible = {}
	for key, w in wallFrames(b) do
		if key == b.back then
			solidWall(b, w[1], w[2], w[3], S, 12, opts.color, "Brick", 0)
		else
			local o = table.clone(opts)
			o.thick = w[3]
			o.ownsCorners = key == "N" or key == "S"
			o.sillCol = if key == b.front then { 150, 142, 128 } else nil
			windowWall(b, w[1], w[2], o)
			table.insert(visible, key)
		end
	end
	local kv = max(1, floor(b.lowestTop / 12))
	voidBox(b, kv * 12 - 1.25)
	for k = kv, S - 1 do
		floorSlab(b, k * 12, 8 * k, { 108, 104, 100 }, 1.2)
	end
	collapseEdge(b, 2 * 12, 16, { 108, 104, 100 })
	table.sort(visible)
	skirtFaces(b, visible)
	coneFromCorner(b, (S - 1) * 12)
end

local function buildTypeC(b)
	b.sootH = 24
	local x1, x2, z1, z2 = b.x1, b.x2, b.z1, b.z2
	local groundCol = { 98, 94, 90 }
	local open = {}
	for _, d in b.doors do
		open[d] = true
	end
	local shutters = 0
	local frames = wallFrames(b)
	for _, key in { "N", "E", "S", "W" } do
		local w = frames[key]
		local f, L, thick = w[1], w[2], w[3]
		if open[key] then
			local a = (L - 16) / 2
			for _, seg in { { 0, a }, { a + 16, L } } do
				local px, pz = fpos(f, (seg[1] + seg[2]) / 2, thick / 2)
				add("Buildings", b.model, px, 6, pz, seg[2] - seg[1], 12, thick, leanM(f.yaw, true), groundCol, "Concrete", { sootH = 24, tag = "wall" })
			end
			local px, pz = fpos(f, L / 2, thick / 2)
			add("Buildings", b.model, px, 10.5, pz, 16, 3, thick, leanM(f.yaw, false), groundCol, "Concrete", { sootH = 24, tag = "wall" })
			shutters += 1
			local sx, sz = fpos(f, L / 2 - 4, 0.6)
			if shutters == 1 then
				add("Buildings", b.model, sx, 7.5, sz, 8, 3, 0.3, M(Ry(f.yaw), Rz(6)), { 86, 82, 78 }, "CorrodedMetal")
			else
				for k = 1, 2 do
					local hx, hz = fpos(f, L / 2 - 4 + k * 2.6, 0.6)
					add("Buildings", b.model, hx, 7.6 - k * 0.3, hz, 2.4, 0.6, 0.3, M(Ry(f.yaw), Rz(25 * R.sign())), { 86, 82, 78 }, "CorrodedMetal", { decor = true })
				end
			end
			-- sign board above the opening, one end dropped, with a faded paint strip
			local gx, gz = fpos(f, L / 2, -0.4)
			local sm = M(Ry(f.yaw), Rz(9 * R.sign()))
			add("Buildings", b.model, gx, 13.2, gz, 16, 2.5, 0.4, sm, { 60, 64, 70 }, "Metal")
			local px2, pz2 = fpos(f, L / 2, -0.66)
			add("Buildings", b.model, px2, 13.2, pz2, 12, 0.8, 0.1, sm, shade({ 140, 52, 44 }, 0.6), "SmoothPlastic", { decor = true })
			for _ = 1, 3 do
				local ox, oz = fpos(f, L / 2 + R.u(-7, 7), -R.u(0.5, 3))
				glassShard(b.model, ox, oz)
			end
		else
			local px, pz = fpos(f, L / 2, thick / 2)
			add("Buildings", b.model, px, 6, pz, L, 12, thick, leanM(f.yaw, true), groundCol, "Concrete", { sootH = 24, tag = "wall" })
		end
	end
	-- upper storey: sandstone render with brick showing through (30% of panels)
	local function upperColor()
		return if R.chance(0.3) then { 118, 62, 46 } else { 150, 132, 108 }
	end
	local back = if open.N then "S" else "N"
	for _, key in { "N", "E", "S", "W" } do
		local w = frames[key]
		if key == back then
			local f, L, thick = w[1], w[2], w[3]
			local h = 12 - 2 * R.int(0, 3)
			local px, pz = fpos(f, L / 2, thick / 2)
			add("Buildings", b.model, px, 12 + h / 2, pz, L, h, thick, leanM(f.yaw, h > 10), { 150, 132, 108 }, "Sandstone", { sootH = 24, tag = "wall" })
		else
			windowWall(b, w[1], w[2], { storeys = 1, H = 12, y0 = 12, mat = "Sandstone", minTop = 16, color = upperColor, thick = w[3], ownsCorners = key == "N" or key == "S" })
		end
	end
	interiorFloor(b, { 84, 80, 76 }, 0.3)
	-- the floor between the storeys survives over the front half; the back half fell in
	local bz = if back == "N" then z1 else z2
	local fz = if back == "N" then 1 else -1
	local midZ = (z1 + z2) / 2
	local frontEdge = if back == "N" then z2 - 2 else z1 + 2
	add("Buildings", b.model, (x1 + x2) / 2, 12 - 0.6, (midZ + frontEdge) / 2, x2 - x1 - 4, 1.2, abs(frontEdge - midZ), I3, { 108, 104, 100 }, "Concrete", { sootH = 24 })
	-- the remaining roof over the front quarter
	add("Buildings", b.model, (x1 + x2) / 2, 24 - 2.6, frontEdge - fz * 4, x2 - x1 - 6, 1.2, 8, M(Rx(R.u(-4, 4)), Rz(R.u(-4, 4))), { 108, 104, 100 }, "Concrete", { sootH = 24 })
	-- fallen roof slab: from the back wall down to the floor at 22 degrees
	local m = Rx(if back == "N" then 22 else -22)
	local _, ey = ext(m, 10, 1.2, 14)
	add("Buildings", b.model, (x1 + x2) / 2 + R.u(-2, 2), ey + 0.3, bz + fz * (2.2 + 14 * cos(rad(22)) / 2), 10, 1.2, 14, m, { 108, 104, 100 }, "Concrete", { sootH = 24 })
	-- interior: counter, fallen shelves, scraps, ember pile
	local cxm = (x1 + x2) / 2
	add("Buildings", b.model, cxm + (x2 - x1) * 0.25, 1.9, midZ + fz * 1, 10, 3.2, 2, Ry(90 + R.u(-4, 4)), { 96, 72, 50 }, "WoodPlanks")
	for _, a in { 20, 70 } do
		local m2 = M(Ry(R.u(0, 360)), Rz(a))
		local _, ey2 = ext(m2, 6, 7, 1.2)
		add("Buildings", b.model, cxm - (x2 - x1) * 0.25 + R.u(-2, 2), ey2 + 0.3, midZ + R.u(-3, 3), 6, 7, 1.2, m2, { 84, 64, 46 }, "WoodPlanks")
	end
	for _ = 1, 4 do
		add("Buildings", b.model, cxm + R.u(-8, 8), 0.33, midZ + R.u(-6, 6), 1, 0.1, 1.5, M(Ry(R.u(0, 360)), Rx(R.u(2, 4))), COL.cloth, "Fabric", { decor = true })
	end
	G.embers[b.ember] = add("Buildings", b.model, cxm - 3, 0.55, midZ - fz * 2, 2, 0.6, 2, Ry(R.u(0, 360)), { 40, 30, 26 }, "Basalt", { name = "EmberPile" })
	-- exposed steel where the roof broke
	local ox, oz = fpos(frames[back][1], frames[back][2] / 2, 2)
	rebarFringe("Buildings", b.model, ox, 23, oz + fz * 8, 1, 0, 0, fz, 4)
	local mb = M(Ry(yawZ(0, fz)), Rx(R.u(5, 20)))
	iBeam("Buildings", b.model, ox + 4, 22.5, oz + fz * 10, 6, mb, COL.beam)
	b.corner = cornerPoint(b, if back == "N" then "NW" else "SE")
	skirtFaces(b, b.doors)
	coneFromCorner(b, 12)
end

local function buildTypeB(b, opts)
	opts = opts or {}
	local S = opts.storeys or 4
	local H = 13
	b.sootH = S * H
	local x1, x2, z1, z2 = b.x1, b.x2, b.z1, b.z2
	local full = S * H
	local colCol, spanCol, slabCol = { 120, 116, 110 }, { 126, 122, 116 }, { 110, 106, 102 }
	local function limit(x, z)
		if not b.corner then
			return S
		end
		local d = max(abs(x - b.corner[1]), abs(z - b.corner[2]))
		return min(S, 1 + floor(d / 8))
	end
	local nx = max(2, floor((x2 - x1 - 2) / 8 + 0.5))
	local nz = max(1, floor((z2 - z1 - 2) / 8 + 0.5))
	local lastTop = -1
	local function colAt(x, z)
		local top = full - 2 * R.int(0, 5)
		if S >= 3 and R.chance(0.3) then
			top -= H
		end
		top = max(top, opts.minTop or 0)
		top = min(top, limit(x, z) * H)
		if abs(top - lastTop) < 0.5 then
			top -= R.u(1, 2)
		end
		lastTop = top
		add("Buildings", b.model, x, top / 2, z, 2, top, 2, leanM(0, top > 10), colCol, "Concrete", { sootH = b.sootH, tag = "wall" })
		if top < full - 0.5 and R.chance(0.4) then
			local ch = R.u(1.5, 3)
			add("Buildings", b.model, x, top + ch / 2 - 0.05, z, 2, ch, 2, Ry(R.u(0, 360)), colCol, "Concrete", { shape = "Wedge", drop = 4 })
		end
		return top
	end
	local colTop = {}
	for i = 0, nx do
		local x = x1 + 1 + (x2 - x1 - 2) * i / nx
		colTop["N" .. i] = colAt(x, z1 + 1)
		colTop["S" .. i] = colAt(x, z2 - 1)
	end
	for i = 1, nz - 1 do
		local z = z1 + 1 + (z2 - z1 - 2) * i / nz
		colTop["W" .. i] = colAt(x1 + 1, z)
		colTop["E" .. i] = colAt(x2 - 1, z)
	end
	if not opts.facade then
		for x = x1 + 16, x2 - 8, 16 do
			for z = z1 + 16, z2 - 8, 16 do
				colAt(x, z)
			end
		end
	end
	local function spans(ax, az, bx, bz, ta, tb, ux, uz)
		local len = sqrt((bx - ax) ^ 2 + (bz - az) ^ 2) - 2
		local mx, mz = (ax + bx) / 2, (az + bz) / 2
		for k = 1, S - 1 do
			local y = k * H
			if min(ta, tb) >= y and k < limit(mx, mz) then
				add("Buildings", b.model, mx, y - 1.25, mz, len, 2.5, 1.6, leanM(yawX(ux, uz), false), spanCol, "Concrete", { sootH = b.sootH, tag = "wall" })
				if R.chance(0.2) then
					for _ = 1, R.int(2, 3) do
						local gs = R.u(1, 3)
						local off = R.u(-len / 2 + 1, len / 2 - 1)
						add("Buildings", b.model, mx + ux * off, y + gs / 2, mz + uz * off, R.u(0.8, 2.5), gs, 0.1, M(Ry(yawX(ux, uz)), Rz(R.u(-15, 15))), { 70, 82, 88 }, "Glass", { shape = "Wedge", decor = true, tr = 0.4, refl = 0.2, drop = 1 })
					end
				end
			end
		end
	end
	for i = 0, nx - 1 do
		local xa = x1 + 1 + (x2 - x1 - 2) * i / nx
		local xb = x1 + 1 + (x2 - x1 - 2) * (i + 1) / nx
		spans(xa, z1 + 1, xb, z1 + 1, colTop["N" .. i], colTop["N" .. (i + 1)], 1, 0)
		spans(xa, z2 - 1, xb, z2 - 1, colTop["S" .. i], colTop["S" .. (i + 1)], 1, 0)
	end
	local function zcol(side, i)
		if i == 0 then
			return colTop[if side == "W" then "N0" else "N" .. nx]
		elseif i == nz then
			return colTop[if side == "W" then "S0" else "S" .. nx]
		end
		return colTop[side .. i]
	end
	for i = 0, nz - 1 do
		local za = z1 + 1 + (z2 - z1 - 2) * i / nz
		local zb = z1 + 1 + (z2 - z1 - 2) * (i + 1) / nz
		spans(x1 + 1, za, x1 + 1, zb, zcol("W", i), zcol("W", i + 1), 0, 1)
		spans(x2 - 1, za, x2 - 1, zb, zcol("E", i), zcol("E", i + 1), 0, 1)
	end
	local kv = 1
	if b.walkIn then
		interiorFloor(b, { 84, 80, 76 }, 0.3)
	else
		kv = max(1, S - 2)
		voidBox(b, kv * H - 1.45)
	end
	for k = (if b.walkIn then 1 else kv), S - 2 do
		floorSlab(b, k * H, 8 * k, slabCol, 1.4, -0.6)
	end
	-- pancaked top slab: 3-4 pieces tilted 8-30 degrees on the slab below
	local pieces = R.int(3, 4)
	local yTop = (S - 1) * H
	for i = 1, pieces do
		local px = x1 + (x2 - x1) * (i - 0.5) / pieces
		local pz = (z1 + z2) / 2 + R.u(-1, 1)
		if limit(px, pz) >= S then
			local w = (x2 - x1) / pieces + 0.6
			local d = max(2, z2 - z1 - 6)
			local m = M(Ry(R.u(-8, 8)), Rz(R.u(8, 30) * R.sign()), Rx(R.u(-4, 4)))
			local _, ey = ext(m, w, 1.4, d)
			add("Buildings", b.model, px, yTop + ey, pz, w, 1.4, d, m, slabCol, "Concrete", { sootH = b.sootH })
		end
	end
	for _ = 1, 3 do
		local L = R.u(8, 14)
		local m = M(Ry(R.u(0, 360)), Rx(90 - R.u(5, 25)))
		local px, pz = R.u(x1 + 3, x2 - 3), R.u(z1 + 2, z2 - 2)
		if limit(px, pz) >= S then
			local _, ey = ext(m, 1.2, 1.4, L)
			iBeam("Buildings", b.model, px, yTop + ey - 1, pz, L, m, COL.beam)
		end
	end
	if not opts.facade then
		local coreH = full - R.u(4, 12)
		local sx = if b.corner and b.corner[1] == x1 then x2 - 7 else x1 + 7
		local sz = if b.corner and b.corner[2] == z1 then z2 - 8 else z1 + 8
		add("Buildings", b.model, sx, coreH / 2, sz, 8, coreH, 10, leanM(0, true), { 100, 96, 92 }, "Concrete", { sootH = coreH, tag = "wall" })
		local kn = 2
		collapseEdge(b, kn * H, 8 * kn, slabCol, 2, 6)
	end
	for _ = 1, 4 do
		local gx = R.u(x1, x2)
		local gz = if R.chance(0.5) then z1 - R.u(0.5, 3) else z2 + R.u(0.5, 3)
		glassShard(b.model, gx, gz)
	end
end

local function buildTypeD(b)
	b.sootH = 18
	local x1, x2, z1, z2 = b.x1, b.x2, b.z1, b.z2
	local brick = { 96, 52, 40 }
	for key, w in wallFrames(b) do
		local f, L, thick = w[1], w[2], w[3]
		local g1, g2
		if key == b.door then
			g1, g2 = L / 2 - 4, L / 2 + 4
		else
			g1, g2 = L * 0.35 - 2, L * 0.35 + 2
		end
		for _, seg in { { 0, g1 }, { g2, L } } do
			if seg[2] - seg[1] > 1 then
				local px, pz = fpos(f, (seg[1] + seg[2]) / 2, thick / 2)
				local h = 5
				-- sooted to V x 0.6 at the top edge: the colour is the mean over the wall
				add("Buildings", b.model, px, h / 2, pz, seg[2] - seg[1], h, thick, leanM(f.yaw, false), brick, "Brick", { vMul = 0.75, tag = "wall" })
			end
		end
	end
	local posts = {}
	for x = x1 + 1, x2 - 1, 6 do
		table.insert(posts, { x, z1 + 1 })
		table.insert(posts, { x, z2 - 1 })
	end
	for z = z1 + 7, z2 - 2, 6 do
		table.insert(posts, { x1 + 1, z })
		table.insert(posts, { x2 - 1, z })
	end
	for _, p in posts do
		local h = if R.chance(0.3) then R.u(4, 9) else 12
		add("Buildings", b.model, p[1], h / 2, p[2], 1, h, 1, leanM(0, false), { 44, 34, 28 }, "WoodPlanks", { sootH = 18 })
	end
	-- rafters at 30 degrees: eaves at 12, ridge (along x) at about 18
	local zc = (z1 + z2) / 2
	local fallen = 0
	for x = x1 + 3, x2 - 3, 4 do
		for _, side in { -1, 1 } do
			if R.chance(0.7) then
				add("Buildings", b.model, x, 15.2, zc + side * 6, 0.6, 0.6, 14, Rx(side * 30), { 30, 27, 25 }, "Basalt")
			elseif fallen < 3 then
				fallen += 1
				local m = M(Ry(R.u(0, 360)), Rx(R.u(40, 60)))
				local _, ey = ext(m, 0.6, 0.6, 14)
				add("Buildings", b.model, x + R.u(-2, 2), ey + 0.2, zc + R.u(-4, 4), 0.6, 0.6, 14, m, { 30, 27, 25 }, "Basalt")
			end
		end
	end
	for x = x1 + 3, x2 - 3, 6 do
		for _, side in { -1, 1 } do
			if not R.chance(0.4) then
				add("Buildings", b.model, x, 15.5, zc + side * 6, 6, 0.3, 8, Rx(side * R.u(28, 35)), { 54, 52, 56 }, "Slate", { sootH = 18 })
			end
		end
	end
	interiorFloor(b, { 84, 80, 76 }, 0.3)
	add("Buildings", b.model, (x1 + x2) / 2 + R.u(-3, 3), 0.29, zc + R.u(-2, 2), 10, 0.1, 8, Ry(R.u(0, 360)), { 46, 42, 40 }, "Ground", { decor = true })
	for _ = 1, 6 do
		local sx = R.u(1, 2.2)
		add("Buildings", b.model, R.u(x1 + 4, x2 - 4), 0.6, R.u(z1 + 4, z2 - 4), sx, sx * 0.7, sx, randM(), { 40, 34, 30 }, "Basalt")
	end
	b.corner = cornerPoint(b, "NE")
	skirtFaces(b, { "N", "E", "S", "W" })
	coneFromCorner(b, 10)
end

-- Pancake collapse (look notes §4 Type E): 4-5 slabs crushed onto column stubs. The
-- highest point of the stack is hTarget (18-22): slab heights are fitted to it, and each
-- stub fills the gap between the slab below and the slab above at its corner.
-- rect = { x1, x2, z1, z2 } keeps every slab's footprint inside it (look notes §7: the
-- stack stays 10 studs from the edge face and from alley walls).
local function slabY(s, x, z, face)
	local nx, ny, nz = app(s.m, 0, 1, 0)
	return s.y + (face * 0.7 - nx * (x - s.x) - nz * (z - s.z)) / ny
end

local function buildPancake(model, cx, cz, w, d, layers, fx, fz, hTarget, rect)
	local slabs = {}
	local lastTilt = 0
	for i = 1, layers do
		local last = i == layers
		local sw, sd = w * R.u(0.85, 1), d * R.u(0.85, 1)
		local m, ox, oz
		if last then
			local yaw = yawZ(-fx, -fz)
			m = M(Ry(yaw), Rx(18))
			ox, oz = fx * 2, fz * 2
			if abs(sin(rad(yaw))) > 0.5 then
				-- yawed a quarter turn: its width runs along the depth
				sw, sd = sd, sw
			end
		else
			local tilt = R.u(3, 12) * (if lastTilt > 0 then -1 else 1)
			lastTilt = tilt
			m = M(Ry(R.u(-6, 6)), Rx(tilt), Rz(R.u(-3, 3)))
			ox, oz = R.u(1, 3) * R.sign(), R.u(1, 3) * R.sign()
		end
		local ex, ey, ez = ext(m, sw, 1.4, sd)
		local x, z = cx + ox, cz + oz
		if rect then
			x = clamp(x, rect[1] + ex, rect[2] - ex)
			z = clamp(z, rect[3] + ez, rect[4] - ez)
		end
		slabs[i] = { m = m, sw = sw, sd = sd, ex = ex, ey = ey, ez = ez, x = x, z = z }
	end
	-- the bottom slab's low edge sits on the ground-floor rubble; the top slab's highest
	-- point is hTarget; the slabs between are spread evenly
	local y1 = slabs[1].ey - 0.4 + R.u(0.3, 1.2)
	local yL = hTarget - slabs[layers].ey
	for i, sl in slabs do
		sl.y = y1 + (yL - y1) * (i - 1) / (layers - 1)
	end
	for i, sl in slabs do
		-- two stubs on opposite corners, from the slab below (or the ground) up to this one
		for _, c in { { -1, -1 }, { 1, 1 } } do
			local sx = R.sign() * c[1]
			local under = slabs[i - 1]
			local hw = min(sl.sw, if under then under.sw else sl.sw) / 2 - 3
			local hd = min(sl.sd, if under then under.sd else sl.sd) / 2 - 3
			local px = (sl.x + (if under then under.x else sl.x)) / 2 + sx * hw
			local pz = (sl.z + (if under then under.z else sl.z)) / 2 + c[2] * hd
			local base = if under then slabY(under, px, pz, 1) else 0
			local top = slabY(sl, px, pz, -1)
			local sh = top - base + 0.2
			if sh >= 0.6 then
				add("Buildings", model, px, base + sh / 2 - 0.1, pz, 2, sh, 2, leanM(0, false), { 120, 116, 110 }, "Concrete", { tag = "wall" })
			end
		end
		add("Buildings", model, sl.x, sl.y, sl.z, sl.sw, 1.4, sl.sd, sl.m, { 108, 104, 100 }, "Concrete", { sootH = 22, tag = "wall" })
		if i % 2 == 0 or i == layers then
			-- rebar on the street-facing edge, under the slab's top so it never adds height
			local rx, rz = sl.x + fx * (sl.ex - 1), sl.z + fz * (sl.ez - 1)
			local ey = slabY(sl, rx, rz, 1)
			rebarFringe("Buildings", model, rx, min(ey, hTarget - 2) - 0.6, rz, fz, -fx, fx, fz, 4)
		end
	end
	return hTarget
end

local function buildTypeE(b)
	local w, d = b.x2 - b.x1, b.z2 - b.z1
	buildPancake(b.model, (b.x1 + b.x2) / 2, (b.z1 + b.z2) / 2, w - 2, d - 2, 5, -1, 0, R.u(18, 22), { b.x1 + 0.5, b.x2 - 0.5, b.z1 + 0.5, b.z2 - 0.5 })
	b.corner = cornerPoint(b, b.cornerName or "NW")
	skirtFaces(b, { "N", "W" })
	coneFromCorner(b, 14)
end

---------------------------------------------------------------------------- facades

-- side of a facade footprint: the 34-deep axis runs from 102 to 136
local function facadeSide(fc)
	if fc.z2 == -102 then
		return "N"
	elseif fc.z1 == 102 then
		return "S"
	elseif fc.x2 == -102 then
		return "W"
	end
	return "E"
end

local SIDE_N = { N = { 0, -1 }, S = { 0, 1 }, W = { -1, 0 }, E = { 1, 0 } }

local function buildFacade(fc)
	local model = fc.name
	local side = facadeSide(fc)
	local out = SIDE_N[side]
	-- the street face and the 8-deep returns: an 8-deep box behind the face line
	local x1, x2, z1, z2 = fc.x1, fc.x2, fc.z1, fc.z2
	if side == "N" then
		z1 = -110
	elseif side == "S" then
		z2 = 110
	elseif side == "W" then
		x1 = -110
	else
		x2 = 110
	end
	local b = { name = model, model = model, x1 = x1, x2 = x2, z1 = z1, z2 = z2 }
	-- inner street-facing corner for the collapse bite
	local cornerX = if out[1] ~= 0 then (if out[1] < 0 then x2 else x1) else (if R.chance(0.5) then x1 else x2)
	local cornerZ = if out[2] ~= 0 then (if out[2] < 0 then z2 else z1) else (if R.chance(0.5) then z1 else z2)
	if fc.type == "E" then
		local cx, cz = (fc.x1 + fc.x2) / 2, (fc.z1 + fc.z2) / 2
		-- the stack sits against the street face line and stays clear of the edge face
		-- (|c| 136) and of alley and pocket walls: look notes §7 asks for 10 studs; 12
		-- also puts the wall tops beyond a running jump (about 10.4) from the stack top
		local rect = { fc.x1 + 0.5, fc.x2 - 0.5, fc.z1 + 0.5, fc.z2 - 0.5 }
		local axisLo, axisHi = if out[1] == 0 then 3 else 1, if out[1] == 0 then 4 else 2
		if out[1] + out[2] < 0 then
			rect[axisLo] = -124
		else
			rect[axisHi] = 124
		end
		for _, al in G.cfg.alleys do
			-- alleys running out through this facade's edge side
			if (al.axis == "z") == (out[1] == 0) and al.dir == out[1] + out[2] then
				local lo, hi = if al.axis == "z" then 1 else 3, if al.axis == "z" then 2 else 4
				if al.c > rect[hi] - 1 and al.c - 11.5 - 12 < rect[hi] then
					rect[hi] = al.c - 11.5 - 12
				elseif al.c < rect[lo] + 1 and al.c + 11.5 + 12 > rect[lo] then
					rect[lo] = al.c + 11.5 + 12
				end
			end
		end
		-- and 12 clear of the neighbouring facades on the same side (their upper floors)
		for _, other in G.cfg.facades do
			if other ~= fc and facadeSide(other) == side then
				local lo, hi = if out[1] == 0 then 1 else 3, if out[1] == 0 then 2 else 4
				local oLo, oHi = if out[1] == 0 then other.x1 else other.z1, if out[1] == 0 then other.x2 else other.z2
				if oHi <= rect[lo] and oHi + 12 > rect[lo] then
					rect[lo] = oHi + 12
				elseif oLo >= rect[hi] and oLo - 12 < rect[hi] then
					rect[hi] = oLo - 12
				end
			end
		end
		local along = (if out[1] == 0 then rect[2] - rect[1] else rect[4] - rect[3])
		local w = if out[1] == 0 then min(28, along) else 19
		local d = if out[1] == 0 then 19 else min(28, along)
		local mid = if out[1] == 0 then (rect[1] + rect[2]) / 2 else (rect[3] + rect[4]) / 2
		if out[1] == 0 then
			cx = mid
			cz -= out[2] * ((fc.z2 - fc.z1) / 2 - d / 2 - 0.5)
		else
			cz = mid
			cx -= out[1] * ((fc.x2 - fc.x1) / 2 - w / 2 - 0.5)
		end
		buildPancake(model, cx, cz, w, d, 5, -out[1], -out[2], R.u(18, 22), rect)
		b.corner = { cornerX, cornerZ }
	elseif fc.type == "B" then
		b.corner = nil -- facades keep their 18-high silhouette: no collapse bite
		buildTypeB(b, { storeys = 2, minTop = 18, facade = true })
	else
		local S = 2
		b.sootH = S * 12
		local color = function()
			return R.pick(A_BRICKS)
		end
		b.corner = nil
		local frames = wallFrames(b)
		local face = if side == "N" then "S" elseif side == "S" then "N" elseif side == "W" then "E" else "W"
		for key, w in frames do
			if key == face then
				windowWall(b, w[1], w[2], {
					storeys = S, H = 12, mat = "Brick", minTop = 18, color = color, thick = w[3],
					ownsCorners = true, corniceCol = { 140, 134, 124 },
				})
			elseif key ~= side then
				-- returns: one solid part per storey
				solidWall(b, w[1], w[2], w[3], S, 12, color, "Brick", 18)
			end
		end
		voidBox(b, 11)
		local fw = frames[face][1]
		rebarFringe("Buildings", model, fw.ox + fw.ux * 6, 12, fw.oz + fw.uz * 6, fw.ux, fw.uz, fw.nx, fw.nz, 4)
	end
	-- skirt along the street face, glass under B faces
	local faceF = wallFrames({ x1 = fc.x1, x2 = fc.x2, z1 = fc.z1, z2 = fc.z2 })[if side == "N" then "S" elseif side == "S" then "N" elseif side == "W" then "E" else "W"]
	local ff = faceF[1]
	skirt(model .. "Skirt", ff.ox, ff.oz, ff.ux, ff.uz, ff.nx, ff.nz, faceF[2])
	if fc.cone then
		local dir = deg(atan2(out[2], -out[1]))
		cone(model .. "Cone", cornerX - out[1] * 1.5, cornerZ - out[2] * 1.5, dir, R.u(8, 14))
	end
end

---------------------------------------------------------------------------- edge wall

local function buildEdge()
	G.cat = "edge"
	local B = G.cfg.budget
	local sides = {
		{ "N", -140, 140, function(s, t)
			return s, -136 - t
		end, 0 },
		{ "S", -140, 140, function(s, t)
			return s, 136 + t
		end, 0 },
		{ "W", -136, 136, function(s, t)
			return -136 - t, s
		end, 90 },
		{ "E", -136, 136, function(s, t)
			return 136 + t, s
		end, 90 },
	}
	local beamAt = 0
	local blocks = 0
	for _, sd in sides do
		local s0, s1, at, yaw = sd[2], sd[3], sd[4], sd[5]
		local count = floor((s1 - s0) / 10 + 0.5)
		local step = (s1 - s0) / count
		local prevTop = 0
		for i = 0, count - 1 do
			local L = step + 1
			local cs = s0 + (i + 0.5) * step
			local H = R.u(15.2, 18.5)
			local T = R.u(6, 8)
			blocks += 1
			local brick = blocks % 2 == 0
			local col = if brick then { 102, 58, 44 } else { 104, 100, 96 }
			-- inner face on |c| = 136: the centre sits T/2 outward, plus jitter room
			local px, pz = at(cs, T / 2 + 0.6)
			local m = M(Ry(yaw + R.u(-3, 3)), Rx(R.u(-2, 2)))
			add("Edge", nil, px, H / 2 - 0.5, pz, L, H, T, m, col, if brick then "Brick" else "Concrete", { tag = "wall" })
			local lowerTop = H - 0.5
			-- exactly 1 upper block: tops 18-26, never within 1 of the neighbour
			local ul, ut = R.u(5, 9), R.u(4, 6)
			local top = clamp(lowerTop + R.u(4, 8) - 0.8, 18, 26)
			if abs(top - prevTop) < 1 then
				top = if top + 1.5 <= 26 then top + 1.5 else top - 1.5
			end
			prevTop = top
			local uh = top - lowerTop + 0.8
			local off = R.u(-1.5, 1.5)
			local ux, uz = at(cs + off, ut / 2 + 1.4)
			local slate = R.chance(0.5)
			add("Edge", nil, ux, lowerTop + uh / 2 - 0.8, uz, ul, uh, ut, M(Ry(yaw + R.u(-6, 6)), Rx(R.u(4, 12) * R.sign())), if slate then { 80, 78, 76 } else { 96, 92, 88 }, if slate then "Slate" else "Concrete")
			-- a cap for every 2 blocks
			if i % 2 == 0 then
				local cx, cz = at(cs + off + ul / 2 * R.sign(), 3)
				local cs2 = R.u(2.5, 4)
				add("Edge", nil, cx, top + cs2 / 2 - 1, cz, cs2, cs2, cs2 * 1.2, Ry(yaw + R.int(0, 3) * 90), { 96, 92, 88 }, "Concrete", { shape = if R.chance(0.5) then "CornerWedge" else "Wedge" })
			end
			-- every 30 studs, a beam stub sticks up 3-6 at 10-30 degrees
			beamAt += step
			if beamAt >= 30 then
				beamAt -= 30
				local bx, bz = at(cs, 3)
				local m2 = M(Ry(R.u(0, 360)), Rx(R.u(10, 30)))
				add("Edge", nil, bx, prevTop + R.u(3, 6) - 3 + 0.3, bz, 0.6, 6, 1.4, m2, COL.beam, "CorrodedMetal")
			end
		end
	end
	local inv = { exact = true, tr = 1, noQuery = true, name = "Backstop", collide = true }
	add("Edge", nil, 0, 40, -150, 300, 80, 2, I3, { 0, 0, 0 }, "SmoothPlastic", inv)
	add("Edge", nil, 0, 40, 150, 300, 80, 2, I3, { 0, 0, 0 }, "SmoothPlastic", inv)
	add("Edge", nil, -150, 40, 0, 2, 80, 300, I3, { 0, 0, 0 }, "SmoothPlastic", inv)
	add("Edge", nil, 150, 40, 0, 2, 80, 300, I3, { 0, 0, 0 }, "SmoothPlastic", inv)
	-- talus: one wedge per 24 studs, none in alleys, pockets, zones or behind facades
	local used = 0
	for _, p in G.parts do
		if p.cat == "edge" then
			used += 1
		end
	end
	local room = B.edge - used
	for _, side in { "N", "S", "W", "E" } do
		for s = -124, 124, 24 do
			if room <= 0 then
				break
			end
			local o = SIDE_N[side]
			local w, h, d = R.u(6, 10), R.u(2, 3), R.u(4, 6)
			local t = 136 - d / 2 + 0.3
			local x = if o[1] == 0 then s else o[1] * t
			local z = if o[2] == 0 then s else o[2] * t
			local blocked = inFootprint(x - w / 2 - 1, x + w / 2 + 1, z - w / 2 - 1, z + w / 2 + 1, 0)
			for _, al in G.cfg.alleys do
				local lat = if al.axis == "z" then x - al.c else z - al.c
				local run = if al.axis == "z" then z * al.dir else x * al.dir
				if abs(lat) < 9 + w / 2 + 1 and run > 100 then
					blocked = true
				end
			end
			if not blocked and not hitsZone(x - w / 2, x + w / 2, z - w / 2, z + w / 2) then
				add("Edge", nil, x, h / 2 - 0.05, z, w, h, d, Ry(yawZ(o[1], o[2]) + R.u(-6, 6)), { 88, 80, 72 }, "Ground", { shape = "Wedge" })
				room -= 1
			end
		end
	end
end

---------------------------------------------------------------------------- alleys

local function buildAlley(al)
	G.cat = "alleys"
	local model = "Alley" .. al.name
	-- alley frame: s from the mouth (|c| = 102) outward, t lateral
	local function W(s, t)
		local r = al.dir * (102 + s)
		if al.axis == "z" then
			return al.c + t, r
		end
		return r, al.c + t
	end
	local yawAlong = if al.axis == "z" then 90 else 0
	-- side walls: no yaw; lean only away from the alley, pivoting on the inner bottom
	-- edge so the alley face stays on its line
	local alt = 0
	local function wall(sa, sb, tInner, sgn, thick, h)
		alt += 1
		local useBrick = alt % 2 == 1
		local a = R.u(0, 1.5)
		-- local Z points to +t for both alley axes; lean = Rx(sgn * a)
		local m = M(Ry(yawAlong), Rx(sgn * a))
		local ox, oy, oz = app(m, 0, h / 2, sgn * thick / 2)
		local px, pz = W((sa + sb) / 2, tInner * sgn)
		add("Buildings", model, px + ox, -0.5 + oy, pz + oz, sb - sa, h, thick, m, if useBrick then { 78, 46, 38 } else { 48, 46, 46 }, if useBrick then "Brick" else "Basalt", { vMul = 0.75, tag = "wall" })
		return h - 0.5
	end
	for _, sgn in { -1, 1 } do
		-- the alley section: 3 blocks (inner face 6, 3 thick) with cap wedges
		for i = 0, 2 do
			local sa, sb = i * 6 - (if i == 0 then 0.5 else 0.1), (i + 1) * 6
			local h = R.u(22, 30)
			local top = wall(sa, sb, 6, sgn, 3, h)
			local cx, cz = W((sa + sb) / 2, sgn * 7.5)
			local ch = R.u(1.5, 3)
			add("Buildings", model, cx, top + ch / 2 - 0.3, cz, 3, ch, sb - sa, Ry(yawZ(al.dir * (if al.axis == "x" then 1 else 0), al.dir * (if al.axis == "z" then 1 else 0)) + (if R.chance(0.5) then 180 else 0)), { 70, 46, 40 }, "Brick", { shape = "Wedge", vMul = 0.75 })
		end
		-- the pocket: one block, inner face at 9
		wall(18, 34.5, 9, sgn, 2.5, R.u(22, 30))
	end
	-- cobblestone floor: 12 x 0.1 x 18 and 18 x 0.1 x 16, top 0.06
	local floorM = Ry(yawAlong)
	local fx, fz = W(9, 0)
	add("Ground", model, fx, 0.01, fz, 18, 0.1, 12, floorM, { 60, 58, 56 }, "Cobblestone", { ground = true })
	local px, pz = W(26, 0)
	add("Ground", model, px, 0.01, pz, 16, 0.1, 18, floorM, { 60, 58, 56 }, "Cobblestone", { ground = true })
	for _ = 1, 2 do
		local qx, qz = W(R.u(3, 14), R.u(-3, 3))
		puddle(qx, qz, model, 1, "alleys")
	end
	-- overhead: 2 sagging I-beams and a tarp
	for _, s in { R.u(3, 7), R.u(10, 15) } do
		local x, z = W(s, 0)
		iBeam("Buildings", model, x, R.u(15, 18), z, 13, M(Ry(yawAlong + 90), Rx(R.u(4, 8) * R.sign())), COL.beam, { decor = true })
	end
	local tx, tz = W(R.u(6, 12), 0)
	add("Buildings", model, tx, 16, tz, 8, 0.2, 12, M(Ry(yawAlong), Rz(10)), { 52, 58, 50 }, "Fabric", { decor = true })
	-- broken fire escape, flush to the wall without the skip bin
	local feSide = if al.skip then 1 else -1
	local ex, ez = W(12, feSide * 5.1)
	-- non-collidable, like the overhead beams: a ledge at 11 would be a step to the wall tops
	add("Buildings", model, ex, 11, ez, 6, 0.3, 1.8, M(Ry(yawAlong), Rz(15)), { 70, 66, 62 }, "DiamondPlate", { decor = true })
	for _, d in { -1.5, 1.5 } do
		local rx, rz = W(12 + d, feSide * 5.6)
		add("Buildings", model, rx, 6.5, rz, 0.2, 8, 0.2, Rx(R.u(-6, 6)), { 86, 60, 46 }, "CorrodedMetal", { decor = true })
	end
	-- cables: 3 x 2 drooping segments, outside the spawn zone
	for _ = 1, 3 do
		local s = R.u(2, 15)
		local y = R.u(12.5, 14)
		for _, sgn in { -1, 1 } do
			local x, z = W(s, sgn * 3)
			local m = M(Ry(yawAlong + 90), Rz(sgn * R.u(8, 14)))
			add("Buildings", model, x, y - 0.6, z, 6.2, 0.15, 0.15, m, { 20, 20, 22 }, "Fabric", { shape = "Cylinder", decor = true })
		end
	end
	-- skip bin (Z2, Z4): 6 x 3 x 1.8, back 0.1 off the wall, at 106-112 along the alley
	if al.skip then
		G.cat = "props"
		local sgn = -feSide
		local bx, bz = W(7, sgn * 5)
		add("Props", model, bx, 1.6, bz, 6, 3, 1.8, floorM, { 52, 74, 58 }, "CorrodedMetal", { exact = true, name = "SkipBin" })
		local lx, lz = W(7, sgn * 4.6)
		add("Props", model, lx, 3.3, lz, 6, 0.2, 1.4, M(floorM, Rx(-sgn * 30)), { 46, 66, 52 }, "CorrodedMetal", { exact = true, decor = true })
		for _, e in { -2.2, 2.2 } do
			local wx, wz = W(7 + e, sgn * 5)
			add("Props", model, wx, 0.3, wz, 0.3, 0.6, 0.6, M(floorM, Ry(90)), { 40, 40, 40 }, "Metal", { shape = "Cylinder", exact = true, decor = true })
		end
		G.cat = "alleys"
	end
	-- dying lamp on the wall at y 12, 110 along the alley
	if al.lamp then
		local lx, lz = W(8, 5.5)
		add("Buildings", model, lx, 12.4, lz, 1.2, 0.5, 0.8, Ry(yawAlong), { 50, 50, 52 }, "Metal")
		G.alleyLamps[al.name] = add("Buildings", model, lx, 12.05, lz, 0.8, 0.2, 0.6, Ry(yawAlong), { 40, 44, 48 }, "Glass", { exact = true, decor = true, name = "LampLens" })
	end
	-- fog emitter: invisible, 10 x 1 x 30 along the alley centre
	G.cat = "fog"
	local gx, gz = W(17, 0)
	local sx, sz = if al.axis == "z" then 10 else 30, if al.axis == "z" then 30 else 10
	local fog = add("Props", model, gx, 0.5, gz, sx, 1, sz, I3, { 104, 108, 118 }, "SmoothPlastic", { exact = true, decor = true, tr = 1, name = "AlleyFog" })
	table.insert(G.fx, { fire = false, smoke = false, sparks = false, fog = true, preset = "fog", name = "AlleyFog" .. al.name, partRef = fog })
	local mx, mz = W(25, 0)
	table.insert(G.markers.zombie, { x = mx, y = 3, z = mz, name = al.name })
end

---------------------------------------------------------------------------- wrecks

local function burntCol()
	return lerpC({ 98, 56, 36 }, { 38, 34, 32 }, R.u(0.3, 0.8))
end

-- A wrecked car (20 parts): centre (x, z), yaw of its long axis (+X = front).
-- Returns the engine part, or nil if its footprint breaks a corridor or zone.
local function car(name, x, z, yaw, burnt)
	local base = M(Ry(yaw), Rx(4 * R.sign()))
	local ex, _, ez = ext(base, 14, 5, 7.2)
	if hitsCorridor(x - ex, x + ex, z - ez, z + ez) or hitsZone(x - ex, x + ex, z - ez, z + ez) then
		error("wreck " .. name .. " breaks a corridor or clearance zone")
	end
	local paint = R.pick({ { 92, 104, 112 }, { 128, 112, 90 }, { 110, 46, 40 } })
	local function body()
		return if burnt then burntCol() else shade(paint, 0.7)
	end
	local bodyMat = if burnt then "CorrodedMetal" else "Metal"
	local function put(lx, ly, lz, sx, sy, sz, lm, col, mat, o)
		local dx, dy, dz = app(base, lx, ly, lz)
		return add("Wrecks", name, x + dx, dy, z + dz, sx, sy, sz, M(base, lm or I3), col, mat, o)
	end
	put(0, 1.5, 0, 13, 1.6, 6.2, nil, body(), bodyMat)
	if R.chance(1 / 3) then
		put(4.6, 3.0, 0, 3.6, 0.4, 6, Rz(25), body(), bodyMat)
	else
		put(4.6, 2.5, 0, 3.6, 0.4, 6, Rz(-2), body(), bodyMat)
	end
	put(-4.9, 2.5, 0, 3, 0.4, 6, Rz(4), body(), bodyMat)
	put(6.75, 1.1, 0, 0.6, 0.8, 6.4, Rx(8), { 48, 46, 44 }, "Metal")
	put(-6.75, 1.1, 0, 0.6, 0.8, 6.4, Rx(-8), { 48, 46, 44 }, "Metal")
	for _, side in { -1, 1 } do
		put(2.3, 3.4, side * 2.8, 0.35, 2.4, 0.35, Rz(30), body(), bodyMat)
		put(-2.7, 3.4, side * 2.8, 0.35, 2.4, 0.35, Rz(-20), body(), bodyMat)
	end
	put(-0.2, 4.45, 0, 6, 0.3, 5.8, Rz(3), if burnt and R.chance(0.5) then { 150, 140, 128 } else body(), bodyMat)
	for _, w in { { 4.2, 2.9 }, { 4.2, -2.9 }, { -4.2, 2.9 }, { -4.2, -2.9 } } do
		put(w[1], 1.1, w[2], 0.9, 2.2, 2.2, Ry(90), { 44, 42, 40 }, "Metal", { shape = "Cylinder" })
	end
	-- door hanging open on the left (local -Z) side
	put(1.0, 2.0, -4.0, 4, 2, 0.3, M(Ry(35), Rz(6)), body(), bodyMat)
	put(0.6, 2.4, 0, 2, 1.6, 5, nil, { 28, 26, 25 }, "Basalt")
	put(-1.9, 2.4, 0, 2, 1.6, 5, nil, { 28, 26, 25 }, "Basalt")
	local engine = put(4.7, 2.2, 0, 2.4, 1.4, 3, nil, { 32, 30, 28 }, "Basalt", { name = "Engine" })
	put(2.6, 3.0, 0, 0.1, 0.8, 1.6, Rz(30), { 60, 70, 72 }, "Glass", { shape = "Wedge", decor = true, tr = 0.5 })
	put(6.5, 1.6, 0, 0.4, 0.8, 5, nil, { 34, 32, 30 }, "Metal")
	return engine
end

local function bus()
	local name = "Bus"
	local nose, tail = { 62, 59 }, { 82, 30 }
	local cx, cz = 72, 44
	local yaw = yawX(nose[1] - tail[1], nose[2] - tail[2])
	local base = M(Ry(yaw), Rz(-4), Rx(8))
	local function col(lx)
		if lx > 9 then
			return { 40, 34, 32 }, "CorrodedMetal"
		elseif R.chance(0.3) then
			return { 106, 62, 40 }, "CorrodedMetal"
		end
		return { 150, 118, 56 }, "Metal"
	end
	local function put(lx, ly, lz, sx, sy, sz, lm, c, mat, o)
		local dx, dy, dz = app(base, lx, ly, lz)
		return add("Wrecks", name, cx + dx, dy + 0.3, cz + dz, sx, sy, sz, M(base, lm or I3), c, mat, o)
	end
	put(0, 1.6, 0, 36, 0.6, 9, nil, { 60, 56, 52 }, "Metal")
	for _, side in { -1, 1 } do
		local c, m = col(0)
		put(0, 3.1, side * 4.3, 36, 2.4, 0.4, nil, c, m)
		for i = 0, 8 do
			local lx = -16 + i * 4
			c, m = col(lx)
			put(lx, 6.1, side * 4.3, 0.5, 3.6, 0.4, nil, c, m)
		end
	end
	local c, m = col(-12)
	put(-12, 8.1, 0, 12, 0.4, 9, nil, c, m)
	c, m = col(12)
	put(12, 9.2, 0, 12, 0.4, 9, Rz(20), c, m)
	c, m = col(17.8)
	put(17.8, 5.0, 0, 0.5, 7, 9, nil, c, m)
	c, m = col(-17.8)
	put(-17.8, 5.0, 0, 0.5, 7, 9, nil, c, m)
	for _, side in { -1, 1 } do
		put(17.9, 6.3, side * 2.2, 0.4, 3.6, 0.4, nil, { 40, 36, 34 }, "Metal")
	end
	for _, w in { { 13, 4.2 }, { 13, -4.2 }, { -9, 4.2 }, { -9, -4.2 }, { -12, 4.2 }, { -12, -4.2 } } do
		put(w[1], 1.2, w[2], 0.9, 2.4, 2.4, Ry(90), { 44, 42, 40 }, "Metal", { shape = "Cylinder" })
	end
	for i = 0, 5 do
		put(-12 + i * 4.4, 2.6, (if i % 2 == 0 then 2 else -2), 1.4, 1.6, 3, nil, { 28, 26, 25 }, "Basalt")
	end
	put(18.3, 1.6, 0, 0.6, 0.8, 9.2, nil, { 48, 46, 44 }, "Metal")
	put(-18.3, 1.6, 0, 0.6, 0.8, 9.2, nil, { 48, 46, 44 }, "Metal")
	put(17.6, 8.8, 0, 0.8, 1.2, 5, nil, { 30, 30, 30 }, "Metal")
	put(14, 3.5, 5.3, 2.6, 5, 0.3, Ry(40), { 150, 118, 56 }, "Metal")
	-- engine fire at the tail, about (81, 3, 30)
	return put(-16.5, 2.6, 0, 2.4, 2.2, 6, nil, { 32, 30, 28 }, "Basalt", { name = "Engine" })
end

---------------------------------------------------------------------------- props

local function barrel(x, z, lying, fire)
	local c = R.pick({ { 104, 60, 38 }, { 54, 70, 88 }, { 110, 44, 36 } })
	if lying then
		local m = M(Ry(R.u(0, 360)), Rx(R.u(6, 20)))
		local i = addLoose("Props", nil, x, 1.05, z, 2.8, 2, 2, m, c, "CorrodedMetal", { shape = "Cylinder", name = "Barrel" })
		if i then
			for _, e in { -1.3, 1.3 } do
				local dx, dy, dz = app(m, e, 0, 0)
				add("Props", nil, x + dx, 1.05 + dy, z + dz, 0.15, 2.1, 2.1, m, { 60, 58, 56 }, "Metal", { shape = "Cylinder" })
			end
		end
		return nil
	end
	-- upright (yaw in 90-degree steps keeps the square bounds tight for the corridor rule)
	local m = M(Ry(R.int(0, 3) * 90), Rz(90))
	local i = addLoose("Props", nil, x, 1.4, z, 2.8, 2, 2, m, c, "CorrodedMetal", { shape = "Cylinder", name = "Barrel" })
	if not i then
		return nil
	end
	if fire then
		-- the dark disc is the fire part, 0.3 below the rim
		add("Props", nil, x, 2.55, z, 0.15, 2.1, 2.1, m, { 60, 58, 56 }, "Metal", { shape = "Cylinder" })
		return add("Props", nil, x, 2.5, z, 0.1, 1.8, 1.8, m, { 24, 22, 20 }, "Basalt", { shape = "Cylinder", name = "FireBed", exact = true })
	end
	for _, y in { 0.25, 2.55 } do
		add("Props", nil, x, y, z, 0.15, 2.1, 2.1, m, { 60, 58, 56 }, "Metal", { shape = "Cylinder" })
	end
	return i
end

local function streetLight(x, z, armX, armZ)
	local model = "StreetLight"
	local m = M(Ry(R.u(0, 360)), Rx(R.u(1, 5) * R.sign()), Rz(90))
	add("Props", model, x, 9, z, 18, 0.6, 0.6, m, { 70, 72, 74 }, "Metal", { shape = "Cylinder" })
	add("Props", model, x + armX * 2, 17.8, z + armZ * 2, 4, 0.3, 0.3, Ry(yawX(armX, armZ)), { 70, 72, 74 }, "Metal")
	local hx, hz = x + armX * 3.6, z + armZ * 3.6
	add("Props", model, hx, 17.4, hz, 2, 0.6, 1, Ry(yawX(armX, armZ)), { 52, 54, 56 }, "Metal")
	return add("Props", model, hx, 16.95, hz, 1.4, 0.2, 0.7, Ry(yawX(armX, armZ)), { 40, 44, 48 }, "Glass", { exact = true, decor = true, name = "LampLens" })
end

local function trafficLight(x, z, armX)
	local model = "TrafficLight"
	add("Props", model, x, 7, z, 14, 0.6, 0.6, M(Ry(R.u(0, 360)), Rz(90)), { 70, 72, 74 }, "Metal", { shape = "Cylinder" })
	local m = M(Ry(yawX(armX, 0)), Rz(-8))
	local ax, ay = app(m, 5, 0, 0)
	add("Props", model, x + ax, 13.6 + ay, z, 10, 0.4, 0.4, m, { 70, 72, 74 }, "Metal")
	local ex, ey = app(m, 9.4, 0, 0)
	local hx, hy = x + ex, 13.6 + ey - 1.1
	add("Props", model, hx, hy, z, 1.2, 3.6, 1.2, Ry(R.u(-5, 5)), { 36, 38, 32 }, "Metal")
	for i, c in { { 40, 12, 10 }, { 44, 36, 10 }, { 10, 36, 20 } } do
		add("Props", model, hx, hy + 1.1 - (i - 1) * 1.1, z + 0.65, 0.1, 0.8, 0.8, Ry(90), c, "Glass", { shape = "Cylinder", decor = true, exact = true })
	end
end

local function sandbag(model, x, y, z, yaw)
	local sx, sy, sz = 3 + R.u(-0.15, 0.15), 1 + R.u(-0.15, 0.15), 1.6 + R.u(-0.15, 0.15)
	return add("Props", model, x, y, z, sx, sy, sz, M(Ry(yaw + R.u(-5, 5)), Rx(R.u(-3, 3))), shade({ 140, 122, 90 }, R.u(0.92, 1.08)), "Fabric")
end

-- Checkpoint: 6 bags x 3 courses parallel to the street, centred 7.5 off the
-- centreline, plus 2 loose bags. side = which side of the centreline.
local function checkpoint(x, z, alongX, side)
	G.cat = "checkpoints"
	local model = "Checkpoint"
	for k, y in { 0.65, 1.6, 2.55 } do
		local stagger = if k == 2 then 1.4 else 0
		for i = 0, 5 do
			local s = -7 + i * 2.8 + stagger - (if k == 2 then 2.8 else 0) * 0
			if k == 2 and i == 5 then
				s = -7 - 1.4
			end
			local inset = (k - 1) * 0.15 * side
			local bx = if alongX then x + s else x + inset
			local bz = if alongX then z + inset else z + s
			sandbag(model, bx, y, bz, if alongX then 0 else 90)
		end
	end
	for _ = 1, 2 do
		local bx = if alongX then x + R.u(-6, 6) else x + side * R.u(2.4, 3)
		local bz = if alongX then z + side * R.u(2.4, 3) else z + R.u(-6, 6)
		sandbag(model, bx, 0.55, bz, R.u(0, 360))
	end
end

local function dumpster(x, z, yaw)
	local model = "Dumpster"
	local body = M(Ry(yaw), Rx(3))
	add("Props", model, x, 2.1, z, 6, 3.6, 4, body, { 52, 74, 58 }, "CorrodedMetal")
	local lm = M(body, Rx(-35))
	local lx, ly, lz = app(body, 0, 1.9, -2)
	local qx, qy, qz = app(lm, 0, 0, 2)
	add("Props", model, x + lx + qx, 2.1 + ly + qy, z + lz + qz, 6, 0.2, 4, lm, { 52, 74, 58 }, "CorrodedMetal", { decor = true })
	for _, e in { -3.15, 3.15 } do
		local px, py, pz = app(body, e, 0.6, 0)
		add("Props", model, x + px, 2.1 + py, z + pz, 0.3, 0.3, 2.4, body, { 60, 62, 58 }, "Metal", { decor = true })
	end
	for _, c in { { -2.5, -1.5 }, { 2.5, -1.5 }, { 2.5, 1.5 } } do
		local px, _, pz = app(body, c[1], 0, c[2])
		add("Props", model, x + px, 0.25, z + pz, 0.5, 0.5, 0.5, I3, { 40, 40, 40 }, "Metal", { decor = true })
	end
end

---------------------------------------------------------------------------- base

local function buildBase()
	G.cat = "base"
	local model = "Base"
	local L = G.cfg.groundLayers
	add("Ground", model, 0, L.plaza - 0.2, 0, 40, 0.4, 40, I3, shade({ 96, 92, 88 }, R.u(0.94, 1.06)), "Concrete", { ground = true, name = "Plaza" })
	-- 6 cracks, one per 60-degree sector, never overlapping each other
	local plazaCracks = {}
	for i = 1, 6 do
		for _ = 1, 10 do
			local a = rad((i - 1) * 60 + R.u(-20, 20))
			local r = R.u(10, 18)
			local len, w, yaw = R.u(3, 6), R.u(0.3, 0.6), R.u(0, 360)
			local c = { x = cos(a) * r, z = sin(a) * r, ux = cos(rad(yaw)), uz = -sin(rad(yaw)), hl = len / 2, hw = w / 2 }
			local clear = true
			for _, o in plazaCracks do
				if obbOverlap(c, o) then
					clear = false
				end
			end
			if clear then
				table.insert(plazaCracks, c)
				add("Ground", model, c.x, L.plazaCrack - 0.05, c.z, len, 0.1, w, Ry(yaw), COL.crack, "Basalt", { decor = true, exact = true })
				break
			end
		end
	end
	-- octagonal sandbag ring: apothem 17, gaps 10 wide on the avenue axes, 76 bags
	local apo = 17
	local half = apo * math.tan(rad(22.5))
	local bags = 0
	local fourth = { [1] = true, [5] = true } -- 2 diagonal edges get a 4th course (firing positions)
	for k = 0, 7 do
		local nx, nz = cos(rad(k * 45)), sin(rad(k * 45))
		local tx, tz = -nz, nx
		local yaw = yawX(tx, tz)
		local onAxis = k % 2 == 0
		for c, y in { 0.65, 1.6, 2.55, 3.5 } do
			local slots = {}
			if onAxis then
				slots = { -6.9, 6.9 }
			elseif c == 4 then
				slots = { -1.4, 1.4 }
			else
				for i = 0, 3 do
					table.insert(slots, -4.2 + i * 2.8 + (if c == 2 then 0.7 else 0))
				end
			end
			if c < 4 or (fourth[k] and not onAxis) then
				local r = apo - (c - 1) * 0.15
				for _, s in slots do
					if abs(s) <= half + 0.8 and bags < 76 then
						sandbag(model, nx * r + tx * s, y, nz * r + tz * s, yaw)
						bags += 1
					end
				end
			end
		end
	end
	-- floodlight tower at (-8, -8): legs, braces, platform, housing, lens, ladder
	local tx0, tz0 = -8, -8
	for _, c in { { -1.5, -1.5 }, { 1.5, -1.5 }, { -1.5, 1.5 }, { 1.5, 1.5 } } do
		add("Props", model, tx0 + c[1], 8, tz0 + c[2], 0.5, 16, 0.5, I3, { 74, 76, 78 }, "Metal")
	end
	for i, c in { { 0, -1.5, 0 }, { 0, 1.5, 0 }, { -1.5, 0, 90 }, { 1.5, 0, 90 } } do
		local tilt = if c[3] == 0 then Rz(45) else Rx(45)
		add("Props", model, tx0 + c[1], 4 + (i % 2) * 6, tz0 + c[2], 0.3, 4.2, 0.3, tilt, { 74, 76, 78 }, "Metal")
	end
	add("Props", model, tx0, 16, tz0, 4, 0.4, 4, I3, { 80, 80, 82 }, "DiamondPlate")
	local aim = M(Ry(-135), Rx(-40))
	add("Props", model, tx0, 17.4, tz0, 3, 2, 1.6, aim, { 40, 42, 44 }, "Metal")
	local fx, fy, fz = app(aim, 0, 0, -0.9)
	local lens = add("Props", model, tx0 + fx, 17.4 + fy, tz0 + fz, 2.6, 1.6, 0.2, aim, { 255, 240, 214 }, "Neon", { exact = true, decor = true, name = "FloodLens" })
	for _, d in { -0.4, 0.4 } do
		add("Props", model, tx0 + 1.8, 8, tz0 + d, 0.2, 16, 0.2, I3, { 74, 76, 78 }, "Metal", { decor = true })
	end
	add("Props", model, tx0 + 1.8, 1, tz0 - 1.8, 0.8, 1.2, 0.5, I3, { 60, 64, 58 }, "Metal")
	add("Props", model, -13.5, 1.5, -9.5, 4, 3, 2.6, Ry(R.u(-10, 10)), { 70, 82, 58 }, "Metal")
	add("Props", model, -10.9, 0.25, -9, 3.4, 0.2, 0.2, Ry(10), { 20, 20, 22 }, "Fabric", { shape = "Cylinder", decor = true })
	-- crates (19 parts), against the sandbags, outside the spawn zone and the gaps
	local stacks = { { 9.5, -10.5, 4 }, { 10.5, 10.5, 4 }, { 12.4, -7.9, 3 }, { -11, -12, 3 } }
	for _, st in stacks do
		local s = st[3]
		add("Props", model, st[1], 0.2 + s / 2, st[2], s, s, s, Ry(R.u(-12, 12)), { 126, 98, 64 }, "WoodPlanks")
		add("Props", model, st[1] + R.u(-0.3, 0.3), 0.2 + s + 1.5, st[2] + R.u(-0.3, 0.3), 3, 3, 3, Ry(R.u(-12, 12)), { 126, 98, 64 }, "WoodPlanks")
	end
	add("Props", model, 9.5, 0.2 + 4 + 3 + 0.1, -10.5, 6, 0.2, 5, M(Ry(10), Rz(8)), { 70, 76, 60 }, "Fabric", { decor = true })
	for i = 1, 4 do
		add("Props", model, 13.6, 0.8, 5.3 + i * 1.3, 2.6, 1.2, 1.2, Ry(R.u(-10, 10)), { 66, 76, 52 }, "Metal")
	end
	add("Props", model, 7.8, 0.45, 13.6, 4, 0.5, 4, Ry(R.u(-10, 10)), { 110, 86, 58 }, "WoodPlanks")
	add("Props", model, -13.6, 0.45, -6.4, 4, 0.5, 4, Ry(R.u(-10, 10)), { 110, 86, 58 }, "WoodPlanks")
	for i = 1, 4 do
		add("Props", model, -14.5 + i * 1.1, 0.9, 12.6, 1, 1.4, 0.6, Ry(R.u(-15, 15)), { 104, 40, 34 }, "Metal")
	end
	G.markers.base = table.clone(G.cfg.markers.base)
	G.markers.spawn = table.clone(G.cfg.markers.spawn)
	return lens
end

---------------------------------------------------------------------------- generate

local function scorch()
	for _, p in G.parts do
		if p.material ~= "Neon" and p.material ~= "Glass" and p.transparency ~= 1 then
			for _, f in G.fires do
				local dx, dz = p.pos.x - f[1], p.pos.z - f[2]
				if dx * dx + dz * dz < 196 then
					local c = shade({ p.color.r, p.color.g, p.color.b }, 0.55, 0.7)
					p.color = { r = floor(c[1] + 0.5), g = floor(c[2] + 0.5), b = floor(c[3] + 0.5) }
					break
				end
			end
		end
	end
	-- 1-2 scorch plates on the wall nearest each fire
	for _, f in G.fires do
		local best, bd = nil, 14 * 14
		for _, p in G.parts do
			if p.tag == "wall" and p.size.y > 4 and p.size.x > 3 then
				local dx, dz = p.pos.x - f[1], p.pos.z - f[2]
				local d = dx * dx + dz * dz
				if d < bd then
					best, bd = p, d
				end
			end
		end
		if best then
			local m = M(Rx(best.rot.x), Ry(best.rot.y), Rz(best.rot.z))
			local zx, _, zz = app(m, 0, 0, 1)
			local sgn = if (f[1] - best.pos.x) * zx + (f[2] - best.pos.z) * zz >= 0 then 1 else -1
			local off = best.size.z / 2 + 0.08 + 0.075
			local saved = G.cat
			G.cat = best.cat
			for i = 1, R.int(1, 2) do
				local ax, _, az = app(m, R.u(-1, 1) * best.size.x * 0.2, 0, 0)
				local w, h = min(R.u(4, 7), best.size.x), min(R.u(3, 6), best.size.y)
				local py = clamp(best.pos.y + (i - 1.5) * 1.5, h / 2 + 0.2, best.pos.y + best.size.y / 2 - h / 2)
				add(best.kind, best.model, best.pos.x + zx * off * sgn + ax, py, best.pos.z + zz * off * sgn + az, w, h, 0.15, m, COL.soot, "Slate", { decor = true, vMul = 0.8 })
			end
			G.cat = saved
		end
	end
end

-- Drops parts of a building over its cap: soot, then sills, cornices, wedge caps past 4.
local function enforceCap(model, cap)
	local mine = {}
	for i, p in G.parts do
		if p.model == model and p.kind == "Buildings" then
			table.insert(mine, i)
		end
	end
	local over = #mine - cap
	if over <= 0 then
		return
	end
	local remove = {}
	for prio = 1, 4 do
		local wedges = 0
		for _, i in mine do
			local p = G.parts[i]
			if over > 0 and p.drop == prio and not remove[i] then
				if prio == 4 then
					wedges += 1
					if wedges > 4 then
						remove[i] = true
						over -= 1
					end
				else
					remove[i] = true
					over -= 1
				end
			end
		end
	end
	-- still over: drop the building's last-added non-wall parts (props, steel, slabs)
	for j = #mine, 1, -1 do
		if over <= 0 then
			break
		end
		local i = mine[j]
		if not remove[i] and G.parts[i].tag ~= "wall" and G.parts[i].name == nil then
			remove[i] = true
			over -= 1
		end
	end
	local kept = {}
	for i, p in G.parts do
		if not remove[i] then
			table.insert(kept, p)
		end
	end
	G.parts = kept
end

function RuinsLayout.generate(seed, cfg)
	cfg = cfg or RuinsLayout.defaultConfig()
	R = newRng(seed)
	G = {
		cfg = cfg,
		cat = "misc",
		parts = {},
		lights = {},
		fx = {},
		fires = {},
		embers = {},
		alleyLamps = {},
		markers = { zombie = {}, base = nil, spawn = nil },
		walk = {},
		footprints = {},
		zones = {},
		corridors = table.clone(BASE_CORRIDORS),
		kerbGaps = {},
		counts = {},
		crackCount = 0,
		crackRects = {},
		puddleSites = {},
		puddleParts = 0,
		glass = 0,
		cones = 0,
	}
	for _, b in cfg.buildings do
		table.insert(G.footprints, { b.x1, b.x2, b.z1, b.z2 })
	end
	for _, f in cfg.facades do
		table.insert(G.footprints, { f.x1, f.x2, f.z1, f.z2 })
	end
	table.insert(G.footprints, { 56, 88, 24, 64 }) -- the bus lot
	-- clearance zones: SpawnLocation r 9, every ZombieSpawn r 8 (look notes §1)
	local sp = cfg.markers.spawn
	table.insert(G.zones, { sp.x, sp.z, cfg.markers.spawnRadius })
	for _, al in cfg.alleys do
		local r = al.dir * 127
		local x = if al.axis == "z" then al.c else r
		local z = if al.axis == "z" then r else al.c
		table.insert(G.zones, { x, z, cfg.markers.zombieRadius })
		local a, b = al.dir * 99, al.dir * 136.5
		if al.axis == "z" then
			table.insert(G.corridors, { al.c - 4.3, al.c + 4.3, min(a, b), max(a, b) })
		else
			table.insert(G.corridors, { min(a, b), max(a, b), al.c - 4.3, al.c + 4.3 })
		end
	end
	-- the burning car straddles the N avenue's west kerb: no kerbs under it
	table.insert(G.kerbGaps, { -10.4, -62, 8 })

	buildGround()
	buildSidewalks()
	local floodLens = buildBase()
	buildEdge()
	for _, al in cfg.alleys do
		buildAlley(al)
	end

	-- inner buildings
	G.cat = "inner"
	for _, spec in cfg.buildings do
		G.cat = "inner"
		local b = table.clone(spec)
		b.model = b.name
		b.corner = cornerPoint(b, spec.corner or R.pick({ "NW", "NE", "SW", "SE" }))
		if b.type == "A" then
			buildTypeA(b)
		elseif b.type == "B" then
			buildTypeB(b)
			coneFromCorner(b, 3 * 13)
			G.cat = "rubble"
			skirtFaces(b, { "N", "E", "S", "W" })
		elseif b.type == "C" then
			buildTypeC(b)
		elseif b.type == "D" then
			buildTypeD(b)
		else
			b.cornerName = spec.corner
			buildTypeE(b)
		end
		-- B1 keeps 5 parts of its cap for the debris fire pile added below
		enforceCap(b.name, cfg.caps[b.type] - (if b.name == "B1" then 5 else 0))
	end
	-- B1 debris fire: a fire part plus 4 chunks, inside B1's cap
	G.cat = "inner"
	local debrisBed = add("Buildings", "B1", 36, 0.55, -62, 3, 0.5, 3, Ry(R.u(0, 360)), { 34, 28, 24 }, "Basalt", { name = "FireBed" })
	for _ = 1, 4 do
		local s = R.u(1, 2)
		add("Buildings", "B1", 36 + R.u(-3, 3), 0.5, -62 + R.u(-3, 3), s, s * 0.7, s, randM(), COL.concrete, "Concrete")
	end

	-- facade ruins
	for _, fc in cfg.facades do
		G.cat = "facades"
		buildFacade(fc)
		enforceCap(fc.name, cfg.caps.F)
	end

	-- wrecks (whole footprints outside corridors and zones)
	G.cat = "wrecks"
	local burning = car("Car1", -10, -62, 90 + R.u(0, 6), true)
	car("Car2", -45, 10.4, 180 + R.u(0, 6), true)
	car("Car3", 50, -10.4, R.u(0, 6), true)
	car("Car4", -28, -77, R.u(10, 40), true)
	car("Car5", 35, 70, R.u(10, 40), true)
	car("Car6", -118, 8, R.u(10, 40), true)
	car("Car7", -72, 64, R.u(10, 40), false)
	car("Car8", 36, -32, 90 + R.u(10, 40), false)
	car("Car9", -68, -32, R.u(10, 40), false)
	local busEngine = bus()

	-- props: barrels, dumpsters, lights
	G.cat = "props"
	local baseBarrel = barrel(-10, 10, false, true)
	local ringBarrel = barrel(-100.5, -16, false, true)
	local spots = {
		{ 12.5, -60 }, { 13, -62.2 }, { -12.6, 45 }, { 60, 12.8 }, { 62.2, 13 }, { -70, -12.8 },
		{ -86.2, -70 }, { 86.3, 50 }, { -40, 86.2 }, { 40, -86.3 }, { -30, 30 }, { 30, -40 },
		{ 66, -50 }, { -60, -48 }, { -75, 52 }, { 45, 60 }, { 75, 15.5 }, { -25, 15.5 },
		{ -50, -15.5 }, { 15.5, 70 }, { -15.5, -75 }, { 86.2, -70 },
	}
	for i, s in spots do
		barrel(s[1] + R.u(-0.4, 0.4), s[2] + R.u(-0.4, 0.4), i % 3 == 1 or i == 22, false)
	end
	dumpster(-33, -45, 0)
	dumpster(70, -45, 0)
	dumpster(36, 53, 180)
	G.cat = "lamps"
	local lampLens = streetLight(72, 13.4, 0, -1)
	streetLight(12.6, -50, -1, 0)
	streetLight(-12.6, 70, 1, 0)
	streetLight(-60, -12.6, 0, 1)
	streetLight(85.6, -60, -1, 0)
	streetLight(-85.6, -40, 1, 0)
	-- the fallen one: snapped stub, pole along the W avenue's sidewalk on rubble at 6 degrees
	add("Props", "StreetLight", -30, 0.6, -12.4, 1.2, 0.6, 0.6, Rz(90), { 70, 72, 74 }, "Metal", { shape = "Cylinder" })
	add("Props", "StreetLight", -39.5, 1.25, -12.6, 18, 0.6, 0.6, M(Ry(180), Rz(6)), { 70, 72, 74 }, "Metal", { shape = "Cylinder" })
	add("Props", "StreetLight", -48.3, 2.0, -11.2, 4, 0.3, 0.3, Ry(80), { 70, 72, 74 }, "Metal", { decor = true })
	add("Props", "StreetLight", -48.6, 1.6, -10.2, 2, 0.6, 1, Ry(80), { 52, 54, 56 }, "Metal")
	add("Props", "StreetLight", -48.6, 1.25, -10.2, 1.4, 0.2, 0.7, Ry(80), { 40, 44, 48 }, "Glass", { decor = true, exact = true })
	trafficLight(12.4, -86.4, -1)
	trafficLight(-12.4, 86.4, 1)
	checkpoint(-7.5, -40, false, -1)
	checkpoint(40, 7.5, true, 1)

	-- rubble scatter clusters (5 pieces each): kerbs, wrecks and the rubble yards
	G.cat = "rubble"
	local wreckSpots = { { -45, 10 }, { 50, -10 }, { -28, -77 }, { 35, 70 }, { -72, 64 }, { 36, -32 }, { -68, -32 }, { -118, 8 } }
	for i = 1, cfg.counts.scatter do
		local x, z
		if i <= #wreckSpots then
			local a = rad(R.u(0, 360))
			x, z = wreckSpots[i][1] + cos(a) * 7, wreckSpots[i][2] + sin(a) * 7
		elseif i % 2 == 0 then
			x, z = yardPoint(3)
		else
			x, z = streetPoint()
		end
		if x then
			for _ = 1, 3 do
				chunk("Rubble", "Scatter", x + R.u(-2.5, 2.5), z + R.u(-2.5, 2.5), R.u(1, 2.4))
			end
			local roll = R.next()
			if roll < 0.35 then
				cloth("Scatter", x + R.u(-2, 2), z + R.u(-2, 2))
				chunk("Rubble", "Scatter", x, z, R.u(1.5, 3))
			elseif roll < 0.6 then
				rebarBundle("Rubble", "Scatter", x, z, 2)
			else
				brickPile("Rubble", "Scatter", x, z, R.u(0, 360), R.u(4, 6), R.u(1.5, 2.2))
			end
		end
	end
	-- the rubble yards: broken foundation walls (facade budget) and more debris
	local function countCat(cat)
		local n = 0
		for _, p in G.parts do
			if p.cat == cat then
				n += 1
			end
		end
		return n
	end
	G.cat = "facades"
	local yardRoom = cfg.budget.facades - countCat("facades") - 20
	for _ = 1, 40 do
		if yardRoom < 4 then
			break
		end
		local x, z = yardPoint(6)
		if x then
			local yaw = R.int(0, 3) * 90 + R.u(-4, 4)
			local h1, h2 = R.u(2, 6), R.u(2, 5)
			local l1, l2 = R.u(5, 10), R.u(4, 8)
			-- next to a facade or building the walls stay low and uncapped, so they are no
			-- step up to its storey ledges (11-13) and from there to the edge (look notes §7)
			local low = inFootprint(x - 12, x + 12, z - 12, z + 12, 0)
			if low then
				h1, h2 = min(h1, 3.5), min(h2, 3.5)
			end
			local col = if R.chance(0.6) then R.pick(A_BRICKS) else { 104, 100, 96 }
			local mat = if col[1] == 104 then "Concrete" else "Brick"
			local m1 = leanM(yaw, false)
			local a = addLoose("Buildings", "Yard", x, h1 / 2 - 0.3, z, l1, h1, 1.8, m1, col, mat, { tag = "wall" })
			if a then
				yardRoom -= 1
				local ux, _, uz = app(Ry(yaw), 1, 0, 0)
				local vx, _, vz = app(Ry(yaw), 0, 0, 1)
				local bx, bz = x + ux * (l1 / 2 - 0.9) + vx * (l2 / 2 - 0.9), z + uz * (l1 / 2 - 0.9) + vz * (l2 / 2 - 0.9)
				if addLoose("Buildings", "Yard", bx, h2 / 2 - 0.3, bz, 1.75, h2, l2, leanM(yaw, false), col, mat, { tag = "wall" }) then
					yardRoom -= 1
				end
				local ch = R.u(1.5, 2.5)
				if not low and addLoose("Buildings", "Yard", x - ux * l1 * 0.25, h1 - 0.3 + ch / 2 - 0.05, z - uz * l1 * 0.25, 1.8, ch, 3, Ry(yaw + 90 * R.sign()), col, mat, { shape = "Wedge" }) then
					yardRoom -= 1
				end
				G.cat = "rubble"
				chunk("Rubble", "Yard", x + vx * -2, z + vz * -2, R.u(1.2, 2.5))
				G.cat = "facades"
			end
		end
	end
	G.cat = "rubble"
	for _ = 1, 60 do
		if countCat("rubble") >= cfg.budget.rubble - 12 - (cfg.counts.glass - G.glass) then
			break
		end
		local x, z = yardPoint(3)
		if x then
			for _ = 1, 3 do
				chunk("Rubble", "Yard", x + R.u(-3, 3), z + R.u(-3, 3), R.u(1, 2.8))
			end
			if R.chance(0.5) then
				brokenSlab("Rubble", "Yard", x + R.u(-2, 2), z + R.u(-2, 2), R.u(0, 360))
			else
				brickPile("Rubble", "Yard", x, z, R.u(0, 360), R.u(4, 7), R.u(1.5, 2.6))
			end
		end
	end

	-- glass top-up under the B and C facades
	for _ = 1, 40 do
		if G.glass >= cfg.counts.glass then
			break
		end
		local b = cfg.buildings[R.pick({ 3, 4, 5, 6 })]
		glassShard(b.name, R.u(b.x1, b.x2), if R.chance(0.5) then b.z1 - R.u(0.5, 3) else b.z2 + R.u(0.5, 3))
	end

	-- fires, lights and fx (look notes §6)
	local LC = cfg.lights
	local function fireFx(name, part, preset)
		assert(part, "missing fire part " .. name)
		table.insert(G.fx, { fire = true, smoke = true, sparks = true, fog = false, preset = preset, name = name, partRef = part })
		table.insert(G.fires, { part.pos.x, part.pos.z })
	end
	fireFx("FireCar", burning, "car")
	fireFx("FireBarrelBase", baseBarrel, "barrel")
	fireFx("FireBarrelRing", ringBarrel, "barrel")
	fireFx("FireBus", busEngine, "bus")
	fireFx("FireDebris", debrisBed, "debris")
	local function light(part, l)
		l.partRef = part
		table.insert(G.lights, l)
	end
	light(burning, { kind = "point", color = LC.fire, brightness = 2.8, range = 24, shadows = true, flicker = true, mode = "fire", name = "FireLightCar" })
	light(baseBarrel, { kind = "point", color = LC.fire, brightness = 2.2, range = 20, shadows = true, flicker = true, mode = "fire", name = "FireLightBase" })
	light(ringBarrel, { kind = "point", color = LC.fire, brightness = 2.2, range = 18, shadows = false, flicker = true, mode = "fire", name = "FireLightRing" })
	light(busEngine, { kind = "point", color = LC.fire, brightness = 2.5, range = 22, shadows = true, flicker = true, mode = "fire", name = "FireLightBus" })
	light(debrisBed, { kind = "point", color = LC.debris, brightness = 2.0, range = 20, shadows = false, flicker = true, mode = "fire", name = "FireLightDebris" })
	light(floodLens, { kind = "spot", color = LC.flood, brightness = 3.5, range = 60, shadows = true, flicker = true, mode = "flood", name = "Floodlight", angle = 75, face = "Front" })
	light(lampLens, { kind = "point", color = LC.lamp, brightness = 1.2, range = 20, shadows = false, flicker = true, mode = "sputter", name = "StreetLamp" })
	light(G.embers[8], { kind = "point", color = LC.ember, brightness = 1.2, range = 14, shadows = false, flicker = true, mode = "ember", name = "EmberC1" })
	light(G.embers[9], { kind = "point", color = LC.ember, brightness = 1.2, range = 14, shadows = false, flicker = true, mode = "ember", name = "EmberC2" })
	light(G.alleyLamps.Z1, { kind = "point", color = LC.alley, brightness = 0.6, range = 14, shadows = false, flicker = true, mode = "alley", name = "AlleyLampZ1" })
	light(G.alleyLamps.Z4, { kind = "point", color = LC.alley, brightness = 0.6, range = 14, shadows = false, flicker = true, mode = "alley", name = "AlleyLampZ4" })
	scorch()

	-- walk lines: base -> avenue -> ring centre (95) -> alley -> marker
	local base = G.markers.base
	for _, z in G.markers.zombie do
		local line = { { x = base.x, z = base.z } }
		if abs(z.z) > abs(z.x) then
			local sz = if z.z < 0 then -95 else 95
			table.insert(line, { x = 0, z = sz })
			table.insert(line, { x = z.x, z = sz })
		else
			local sx = if z.x < 0 then -95 else 95
			table.insert(line, { x = sx, z = 0 })
			table.insert(line, { x = sx, z = z.z })
		end
		table.insert(line, { x = z.x, z = z.z })
		table.insert(G.walk, line)
	end

	-- resolve part references to indices; strip the build-only fields
	local index = {}
	for i, p in G.parts do
		index[p] = i
		p.ext = nil
		p.drop = nil
	end
	for _, l in G.lights do
		l.part = index[l.partRef]
		local p = l.partRef
		l.pos = { x = p.pos.x, y = p.pos.y, z = p.pos.z }
		l.partRef = nil
	end
	for _, f in G.fx do
		f.part = index[f.partRef]
		local p = f.partRef
		f.pos = { x = p.pos.x, y = p.pos.y, z = p.pos.z }
		f.partRef = nil
	end

	local out = {
		parts = G.parts,
		lights = G.lights,
		fx = G.fx,
		markers = G.markers,
		walk = G.walk,
		stats = { cracks = G.crackCount, cones = G.cones, puddles = G.puddleParts, glass = G.glass },
	}
	G, R = nil, nil
	return out
end

return RuinsLayout
