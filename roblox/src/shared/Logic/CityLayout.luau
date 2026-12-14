--!strict
-- Metro city generator (pure). Builds a list of part specs from a seed and the city
-- config (Balance.city); City.server.luau turns them into Parts. Values come from the
-- look notes (docs/superpowers/specs/2026-12-14-roblox-look.md); section numbers below
-- point there. Units are studs. Requires nothing and uses no Roblox globals.
--
-- PartSpec fields:
--   kind, folder ("Roads" | "Buildings" | "Lights"), group (Model name, or nil),
--   pos {x,y,z}, size {x,y,z}, color {r,g,b} (0-255), material (Enum.Material name),
--   neon (true when the day material is Neon), collide, shape ("Cylinder" | "Ball"),
--   rot {x,y,z} in degrees (CFrame.Angles order), transparency, reflectance,
--   night {material, color} (look at night; nil = no change), light (true = street
--   lamp SpotLight in this part), gui {faces, text, textColor, bg, nightSwitch}.

export type Vec = { x: number, y: number, z: number }
export type RGB = { r: number, g: number, b: number }
export type PartSpec = {
	kind: string,
	folder: string,
	group: string?,
	pos: Vec,
	size: Vec,
	color: RGB,
	material: string,
	neon: boolean?,
	collide: boolean?,
	shape: string?,
	rot: Vec?,
	transparency: number?,
	reflectance: number?,
	night: { material: string, color: RGB }?,
	light: boolean?,
	gui: { faces: { string }, text: string, textColor: RGB, nightSwitch: boolean }?,
}
export type City = {
	parts: { PartSpec },
	spawns: { Vec },
	sidewalkPaths: { { Vec } },
	depot: Vec,
	drops: { Vec },
	carPoints: { Vec },
	policeStation: Vec,
	centre: Vec,
}

local CityLayout = {}

local function rgb(r: number, g: number, b: number): RGB
	return { r = r, g = g, b = b }
end

local function vec(x: number, y: number, z: number): Vec
	return { x = x, y = y, z = z }
end

-- Park-Miller generator: products stay below 2^53, so it is exact in doubles.
local function makeRng(seed: number)
	local s = math.floor(math.abs(seed)) % 2147483646 + 1
	local r = {}
	function r.next(): number
		s = (s * 48271) % 2147483647
		return (s - 1) / 2147483646
	end
	function r.int(a: number, b: number): number
		return a + math.floor(r.next() * (b - a + 1))
	end
	function r.range(a: number, b: number): number
		return a + r.next() * (b - a)
	end
	function r.pick<T>(list: { T }): T
		return list[r.int(1, #list)]
	end
	return r
end

-- Look notes colours ----------------------------------------------------------------

local SLAB_TOP = 0.8

local WARM = rgb(230, 170, 96)
local COOL = rgb(130, 165, 230)

local SHOPS = {
	{ "TOKO JAYA", rgb(184, 53, 42), rgb(255, 233, 168) },
	{ "APOTEK", rgb(31, 122, 90), rgb(232, 255, 244) },
	{ "KOPI SENJA", rgb(58, 36, 24), rgb(255, 179, 90) },
	{ "WARUNG 24", rgb(216, 162, 28), rgb(42, 26, 10) },
	{ "BENGKEL", rgb(42, 63, 106), rgb(255, 255, 255) },
	{ "LAUNDRY", rgb(43, 138, 192), rgb(255, 255, 255) },
	{ "ROTI MANIS", rgb(138, 58, 90), rgb(255, 214, 230) },
	{ "PONSEL", rgb(28, 28, 34), rgb(74, 240, 255) },
	{ "BAR NEON", rgb(20, 12, 28), rgb(255, 74, 200) },
	{ "HOTEL KOTA", rgb(74, 26, 26), rgb(255, 207, 90) },
}

local AWNINGS = { rgb(168, 32, 28), rgb(42, 74, 52), rgb(42, 74, 122), rgb(224, 96, 26) }

local BLADES = {
	{ "HOTEL", rgb(58, 16, 16), rgb(255, 207, 90) },
	{ "BAR", rgb(20, 12, 28), rgb(255, 74, 200) },
	{ "OBAT", rgb(14, 58, 42), rgb(122, 255, 192) },
	{ "MOTEL", rgb(16, 32, 58), rgb(106, 200, 255) },
}

type Style = {
	floors: { number },
	w: { number },
	d: { number },
	material: string,
	colors: { RGB },
	trimMat: string,
	trim: RGB,
	band: RGB,
	bandRefl: number,
	lit: number,
	cool: number,
	pil: number,
}

-- Section 2.2. Office footprints are capped at 58 so a tower fits a 60-stud quadrant.
local STYLES: { [string]: Style } = {
	A = {
		floors = { 3, 5 },
		w = { 36, 52 },
		d = { 36, 52 },
		material = "Brick",
		colors = { rgb(139, 74, 58), rgb(94, 68, 56) },
		trimMat = "Concrete",
		trim = rgb(201, 187, 168),
		band = rgb(38, 46, 58),
		bandRefl = 0.1,
		lit = 0.55,
		cool = 0.16,
		pil = 10,
	},
	B = {
		floors = { 2, 3 },
		w = { 24, 36 },
		d = { 40, 48 },
		material = "Plaster",
		colors = { rgb(187, 166, 132), rgb(143, 154, 136), rgb(214, 200, 170) },
		trimMat = "Plaster",
		trim = rgb(221, 208, 180),
		band = rgb(34, 40, 48),
		bandRefl = 0.1,
		lit = 0.55,
		cool = 0.16,
		pil = 10,
	},
	C = {
		floors = { 8, 14 },
		w = { 48, 58 },
		d = { 48, 58 },
		material = "Concrete",
		colors = { rgb(142, 146, 150) },
		trimMat = "Concrete",
		trim = rgb(176, 180, 182),
		band = rgb(42, 56, 72),
		bandRefl = 0.15,
		lit = 0.4,
		cool = 0.3,
		pil = 8,
	},
	D = {
		floors = { 5, 8 },
		w = { 40, 56 },
		d = { 36, 48 },
		material = "Limestone",
		colors = { rgb(163, 154, 140) },
		trimMat = "Limestone",
		trim = rgb(236, 230, 220),
		band = rgb(38, 44, 54),
		bandRefl = 0.1,
		lit = 0.6,
		cool = 0.16,
		pil = 10,
	},
}

-- Generator -------------------------------------------------------------------------

function CityLayout.generate(seed: number, cfg): City
	local r = makeRng(seed)
	local parts: { PartSpec } = {}

	local n = cfg.blocks
	local slab = cfg.slab
	local roadW = cfg.road
	local pitch = slab + roadW
	local half = (n * pitch + roadW) / 2
	local halfSlab = slab / 2
	local halfLot = halfSlab - cfg.sidewalk
	local mid = n // 2 -- index of the avenue road (through the centre)

	local function blockC(i: number): number
		return -half + roadW + halfSlab + i * pitch
	end
	local function roadC(k: number): number
		return -half + roadW / 2 + k * pitch
	end

	local function add(
		kind: string,
		folder: string,
		group: string?,
		x: number,
		y: number,
		z: number,
		sx: number,
		sy: number,
		sz: number,
		color: RGB,
		material: string
	): PartSpec
		local p: PartSpec = {
			kind = kind,
			folder = folder,
			group = group,
			pos = vec(x, y, z),
			size = vec(sx, sy, sz),
			color = color,
			material = material,
			neon = material == "Neon" or nil,
		}
		table.insert(parts, p)
		return p
	end

	-- 1.1 Ground and city edge ------------------------------------------------------
	local ground = add("ground", "Roads", nil, 0, -1, 0, 2 * half, 2, 2 * half, rgb(46, 48, 54), "Asphalt")
	ground.collide = true
	local grass = rgb(62, 82, 46)
	for _, s in { -1, 1 } do
		add("edge", "Roads", nil, 0, -0.8, s * (half + 30), 2 * half + 120, 2, 60, grass, "Grass").collide = true
		add("edge", "Roads", nil, s * (half + 30), -0.8, 0, 60, 2, 2 * half, grass, "Grass").collide = true
	end

	-- Slabs (sidewalk + lot), one per block
	for i = 0, n - 1 do
		for j = 0, n - 1 do
			add("slab", "Roads", nil, blockC(i), SLAB_TOP / 2, blockC(j), slab, SLAB_TOP, slab, rgb(148, 144, 136), "Concrete").collide =
				true
		end
	end

	-- 1.3 Lane lines ----------------------------------------------------------------
	local yellow, white, zebra = rgb(226, 180, 58), rgb(220, 220, 214), rgb(230, 230, 224)
	for k = 0, n do
		local c = roadC(k)
		for s = 0, n - 1 do
			local m = blockC(s)
			for _, o in { -0.6, 0.6 } do
				add("centreLine", "Roads", nil, c + o, 0.045, m, 0.6, 0.05, slab, yellow, "SmoothPlastic")
				add("centreLine", "Roads", nil, m, 0.045, c + o, slab, 0.05, 0.6, yellow, "SmoothPlastic")
			end
			if k == mid then
				for _, o in { -10, 10 } do
					for d = 0, 5 do
						local a = m - halfSlab + 12 + 24 * d
						add("laneDash", "Roads", nil, c + o, 0.045, a, 0.5, 0.05, 8, white, "SmoothPlastic")
						add("laneDash", "Roads", nil, a, 0.045, c + o, 8, 0.05, 0.5, white, "SmoothPlastic")
					end
				end
			end
		end
	end
	-- Crosswalks at the intersections that touch an avenue (look notes 1.3): 8 stripes
	-- per crossing at +-2.5, 7.5, 12.5, 17.5 across the road (they skip the yellow
	-- lines and the dashes), 2 to 14 studs into the segment, centre y 0.095 so a stripe
	-- never shares a plane with the asphalt or a line. Arms that would leave the city
	-- (onto the grass edge) get no crossing.
	local stripeX = { -17.5, -12.5, -7.5, -2.5, 2.5, 7.5, 12.5, 17.5 }
	for a = 0, n do
		for b = 0, n do
			if a == mid or b == mid then
				local x0, z0 = roadC(a), roadC(b)
				local off = roadW / 2 + 2 + 6
				for _, s in { -1, 1 } do
					local okZ = (s < 0 and b > 0) or (s > 0 and b < n)
					local okX = (s < 0 and a > 0) or (s > 0 and a < n)
					for _, q in stripeX do
						if okZ then
							add("crosswalk", "Roads", nil, x0 + q, 0.095, z0 + s * off, 3, 0.05, 12, zebra, "SmoothPlastic")
						end
						if okX then
							add("crosswalk", "Roads", nil, x0 + s * off, 0.095, z0 + q, 12, 0.05, 3, zebra, "SmoothPlastic")
						end
					end
				end
			end
		end
	end

	-- 1.2 Puddles: on the avenues and the roads around the 4 downtown blocks.
	local puddleSegs: { { number } } = {} -- {roadIndex, segmentIndex, axis 0 = N-S / 1 = E-W}
	for s = 0, n - 1 do
		table.insert(puddleSegs, { mid, s, 0 })
		table.insert(puddleSegs, { mid, s, 1 })
	end
	for _, k in { mid - 1, mid + 1 } do
		for _, s in { mid - 1, mid } do
			table.insert(puddleSegs, { k, s, 0 })
			table.insert(puddleSegs, { k, s, 1 })
		end
	end
	for _, seg in puddleSegs do
		for _ = 1, 2 do
			local c = roadC(seg[1]) + (if r.next() < 0.5 then -14 else 14)
			local along = blockC(seg[2]) + r.range(-50, 50)
			local d = r.range(6, 12)
			local x, z = c, along
			if seg[3] == 1 then
				x, z = along, c
			end
			local p = add("puddle", "Roads", nil, x, 0.03, z, 0.04, d, d, rgb(20, 22, 28), "SmoothPlastic")
			p.shape = "Cylinder"
			p.rot = vec(0, 0, 90)
			p.reflectance = 0.25
		end
	end

	-- Building frames: u runs along the street, v points out to the street. ------------
	type Frame = {
		pos: (u: number, v: number) -> (number, number),
		size: (su: number, sv: number) -> (number, number),
		tilt: (deg: number) -> Vec,
		street: string,
		sideFaces: { string },
	}
	local function frame(ox: number, oz: number, face: string): Frame
		if face == "+z" or face == "-z" then
			local sv = if face == "+z" then 1 else -1
			return {
				pos = function(u, v)
					return ox + u, oz + sv * v
				end,
				size = function(su, svv)
					return su, svv
				end,
				tilt = function(deg)
					return vec(sv * deg, 0, 0)
				end,
				street = if face == "+z" then "Back" else "Front",
				sideFaces = { "Left", "Right" },
			}
		end
		local sv = if face == "+x" then 1 else -1
		return {
			pos = function(u, v)
				return ox + sv * v, oz + u
			end,
			size = function(su, svv)
				return svv, su
			end,
			tilt = function(deg)
				return vec(0, 0, -sv * deg)
			end,
			street = if face == "+x" then "Right" else "Left",
			sideFaces = { "Front", "Back" },
		}
	end

	local function addL(f: Frame, group: string, kind: string, u, y, v, su, sy, sv, color, material): PartSpec
		local x, z = f.pos(u, v)
		local sx, sz = f.size(su, sv)
		return add(kind, "Buildings", group, x, y, z, sx, sy, sz, color, material)
	end

	local function nightWindow(lit: number, cool: number)
		if r.next() < lit then
			return { material = "Neon", color = if r.next() < cool then COOL else WARM }
		end
		return nil
	end

	-- 2.3 Shopfront on the street face of a building W wide and D deep.
	local function shopfront(f: Frame, g: string, W: number, D: number)
		local base = SLAB_TOP
		local win = addL(f, g, "shopWindow", 0, base + 1 + 4.5, D / 2 + 0.21, W - 4, 9, 0.4, rgb(24, 30, 38), "Glass")
		win.night = { material = "Neon", color = rgb(255, 214, 150) }
		local a = math.rad(15)
		local awning = addL(
			f,
			g,
			"awning",
			0,
			12.2 - 2.5 * math.sin(a) - 0.2,
			D / 2 + 2.5 * math.cos(a),
			W - 2,
			0.4,
			5,
			r.pick(AWNINGS),
			"Fabric"
		)
		awning.rot = f.tilt(15)
		local shop = r.pick(SHOPS)
		local sign = addL(f, g, "shopSign", 0, 14.5, D / 2 + 0.31, W - 2, 4, 0.6, shop[2], "SmoothPlastic")
		sign.gui = { faces = { f.street }, text = shop[1], textColor = shop[3], nightSwitch = true }
		addL(f, g, "neonTube", 0, 12.65, D / 2 + 0.77, W - 2, 0.3, 0.3, shop[3], "Neon")
	end

	-- 2.1 / 2.2 One building of a style, its street face toward `face`.
	local function building(styleName: string, g: string, ox: number, oz: number, face: string, W: number, D: number): boolean
		local st = STYLES[styleName]
		local f = frame(ox, oz, face)
		local floors = r.int(st.floors[1], st.floors[2])
		local Hb = 14 + 12 * (floors - 1)
		local base = SLAB_TOP
		local top = base + Hb
		local col = r.pick(st.colors)

		addL(f, g, "body", 0, base + Hb / 2, 0, W, Hb, D, col, st.material).collide = true
		for fl = 2, floors do
			local band = addL(f, g, "window", 0, base + 14 + 12 * (fl - 2) + 7, 0, W + 0.4, 5, D + 0.4, st.band, "Glass")
			band.reflectance = st.bandRefl
			band.night = nightWindow(st.lit, st.cool)
		end
		local hp = Hb - 14
		local yc = base + 14 + hp / 2
		local u = -W / 2 + 5
		while u <= W / 2 - 5 + 1e-9 do
			addL(f, g, "pilaster", u, yc, 0, 2, hp, D + 1, col, st.material)
			u += st.pil
		end
		local v = -D / 2 + 5
		while v <= D / 2 - 5 + 1e-9 do
			addL(f, g, "pilaster", 0, yc, v, W + 1, hp, 2, col, st.material)
			v += st.pil
		end

		local hasShop = false
		if styleName == "A" then
			addL(f, g, "cornice", 0, top, 0, W + 1.2, 1.2, D + 1.2, st.trim, st.trimMat)
			addL(f, g, "roofCap", 0, top + 0.8, 0, W - 1, 0.4, D - 1, rgb(72, 70, 68), "Slate")
			if r.next() < 0.6 then
				local tu, tv = r.range(-W / 2 + 6, W / 2 - 6), r.range(-D / 2 + 6, D / 2 - 6)
				addL(f, g, "tankStand", tu, top + 1 + 1.5, tv, 6, 3, 6, rgb(60, 60, 64), "Metal")
				local tank = addL(f, g, "tank", tu, top + 1 + 3 + 4, tv, 6, 8, 6, rgb(120, 84, 56), "Wood")
				-- an upright cylinder: Size (8, 6, 6) turned 90 degrees about Z
				tank.size = vec(8, 6, 6)
				tank.shape = "Cylinder"
				tank.rot = vec(0, 0, 90)
			end
			if r.next() < 0.5 then
				shopfront(f, g, W, D)
				hasShop = true
			end
		elseif styleName == "B" then
			addL(f, g, "parapet", 0, top, 0, W + 0.6, 2, D + 0.6, st.trim, st.trimMat)
			shopfront(f, g, W, D)
			hasShop = true
		elseif styleName == "C" then
			addL(f, g, "crown", 0, top, 0, W + 1, 3, D + 1, st.trim, st.trimMat)
			local roof = top + 1.5
			addL(f, g, "acBox", -W / 4, roof + 2.5, -D / 4, 8, 5, 6, rgb(120, 124, 128), "Metal")
			addL(f, g, "acBox", -W / 4, roof + 2.5, D / 4, 8, 5, 6, rgb(120, 124, 128), "Metal")
			addL(f, g, "stairHut", W / 4, roof + 4.5, 0, 10, 9, 10, rgb(110, 112, 116), "Concrete")
			if floors >= 10 then
				addL(f, g, "aviationLight", W / 4, roof + 9.5, 0, 1, 1, 1, rgb(255, 32, 32), "Neon")
			end
			local lobby = addL(f, g, "lobby", 0, base + 5.5, D / 2 + 0.21, W - 6, 11, 0.4, rgb(42, 56, 72), "Glass")
			lobby.night = { material = "Neon", color = rgb(255, 226, 180) }
		else -- D, stone hotel
			addL(f, g, "cornice", 0, top, 0, W + 1.2, 1.2, D + 1.2, st.trim, st.trimMat)
			local blade = r.pick(BLADES)
			local h = math.min(28, floors * 5)
			local letters = table.concat(string.split(blade[1], ""), "\n")
			local board = addL(f, g, "bladeSign", W / 2 - 1, 18 + h / 2, D / 2 + 3, 1.2, h, 6, blade[2], "SmoothPlastic")
			board.gui = { faces = f.sideFaces, text = letters, textColor = blade[3], nightSwitch = true }
			addL(f, g, "bladeFrame", W / 2 - 1, 18 + h / 2, D / 2 + 3, 1.0, h + 0.8, 6.8, blade[3], "Neon")
			addL(f, g, "canopy", 0, 12, D / 2 + 3, 12, 0.6, 6, rgb(58, 16, 16), "SmoothPlastic")
			addL(f, g, "canopyNeon", 0, 12, D / 2 + 6.15, 12, 0.3, 0.3, blade[3], "Neon")
		end
		return hasShop
	end

	-- 2.4 Park
	local function park(g: string, bx: number, bz: number)
		local lawnTop = SLAB_TOP + 0.4
		add("lawn", "Buildings", g, bx, SLAB_TOP + 0.2, bz, 118, 0.4, 118, rgb(70, 92, 50), "Grass")
		add("parkPath", "Buildings", g, bx, SLAB_TOP + 0.21, bz, 6, 0.42, 118, rgb(170, 164, 152), "Concrete")
		add("parkPath", "Buildings", g, bx, SLAB_TOP + 0.23, bz, 118, 0.42, 6, rgb(170, 164, 152), "Concrete")
		local trees = { { -30, -30 }, { 30, -30 }, { -30, 30 }, { 30, 30 }, { -45, 15 }, { 45, -15 } }
		for _, t in trees do
			local tx, tz = bx + t[1], bz + t[2]
			local trunk = add("trunk", "Buildings", g, tx, lawnTop + 5, tz, 10, 1.6, 1.6, rgb(58, 46, 38), "Wood")
			trunk.shape = "Cylinder"
			trunk.rot = vec(0, 0, 90)
			trunk.collide = true
			local c1 = add("treeTop", "Buildings", g, tx, lawnTop + 10 + 4, tz, 12, 12, 12, rgb(58, 74, 42), "Grass")
			c1.shape = "Ball"
			local c2 = add("treeTop", "Buildings", g, tx + 3, lawnTop + 10 + 6, tz, 9, 9, 9, rgb(66, 84, 46), "Grass")
			c2.shape = "Ball"
		end
		local benches = { { 15, 5.5, true }, { -15, -5.5, true }, { 5.5, -15, false }, { -5.5, 15, false } }
		for _, b in benches do
			local alongX = b[3]
			local sx, sz = if alongX then 6 else 2, if alongX then 2 else 6
			local bsx, bsz = if alongX then 5 else 1.5, if alongX then 1.5 else 5
			add("benchBase", "Buildings", g, bx + b[1], lawnTop + 0.75, bz + b[2], bsx, 1.5, bsz, rgb(44, 47, 51), "Metal")
			add("bench", "Buildings", g, bx + b[1], lawnTop + 1.75, bz + b[2], sx, 0.5, sz, rgb(120, 84, 56), "WoodPlanks")
		end
	end

	-- 2.4 Delivery depot, its street face toward -z. Returns the pickup point.
	local function depot(g: string, bx: number, bz: number): Vec
		local front = bz - halfLot
		add("depotShed", "Buildings", g, bx, SLAB_TOP + 12, front + 20, 60, 24, 40, rgb(90, 98, 104), "Metal").collide = true
		add("depotDoor", "Buildings", g, bx, SLAB_TOP + 8, front - 0.21, 20, 16, 0.4, rgb(60, 64, 70), "Metal")
		local sign = add("depotSign", "Buildings", g, bx, SLAB_TOP + 19, front - 0.31, 24, 4, 0.6, rgb(224, 96, 26), "SmoothPlastic")
		sign.gui = { faces = { "Front" }, text = "DEPOT", textColor = rgb(255, 255, 255), nightSwitch = true }
		local pz = bz - halfSlab + cfg.sidewalk / 2
		local marker = add("depotMarker", "Buildings", g, bx, SLAB_TOP + 0.1, pz, 0.2, 10, 10, rgb(255, 170, 40), "Neon")
		marker.shape = "Cylinder"
		marker.rot = vec(0, 0, 90)
		marker.transparency = 0.3
		return vec(bx, SLAB_TOP, pz)
	end

	-- 2.4 Police station, its street face toward -z. Returns the point in front.
	local function police(g: string, bx: number, bz: number): Vec
		local front = bz - halfLot
		local zc = front + 24
		add("policeBody", "Buildings", g, bx, SLAB_TOP + 14, zc, 72, 28, 48, rgb(220, 224, 230), "Concrete").collide = true
		add("policeBand", "Buildings", g, bx, 14, zc, 72.4, 3, 48.4, rgb(29, 52, 102), "SmoothPlastic")
		for _, y in { SLAB_TOP + 7, SLAB_TOP + 21 } do
			local band = add("window", "Buildings", g, bx, y, zc, 72.4, 5, 48.4, rgb(38, 46, 58), "Glass")
			band.reflectance = 0.1
			band.night = nightWindow(0.55, 0.16)
		end
		local sign = add("policeSign", "Buildings", g, bx, 14, front - 0.5, 30, 5, 0.6, rgb(16, 22, 31), "SmoothPlastic")
		sign.gui = { faces = { "Front" }, text = "POLICE", textColor = rgb(255, 255, 255), nightSwitch = true }
		return vec(bx, SLAB_TOP, bz - halfSlab + cfg.sidewalk / 2)
	end

	-- 3. Street lights: one at the middle of each block side, staggered.
	local lampMetal = rgb(44, 47, 51)
	local function lamp(bx: number, bz: number, side: string)
		local inset = halfSlab - 2
		local x, z, dx, dz -- pole position and outward direction
		if side == "N" then -- north = -z, lamp at 1/4 from the west
			x, z, dx, dz = bx - slab / 4, bz - inset, 0, -1
		elseif side == "S" then -- 3/4 from the west
			x, z, dx, dz = bx + slab / 4, bz + inset, 0, 1
		elseif side == "E" then -- 1/4 from the south (+z)
			x, z, dx, dz = bx + inset, bz + slab / 4, 1, 0
		else -- W, 3/4 from the south
			x, z, dx, dz = bx - inset, bz - slab / 4, -1, 0
		end
		local poleTop = SLAB_TOP + 18
		add("lampPole", "Lights", nil, x, SLAB_TOP + 9, z, 0.6, 18, 0.6, lampMetal, "Metal").collide = true
		local alongX = dx ~= 0
		add(
			"lampArm",
			"Lights",
			nil,
			x + dx * 2.5,
			poleTop - 0.2,
			z + dz * 2.5,
			if alongX then 5 else 0.4,
			0.4,
			if alongX then 0.4 else 5,
			lampMetal,
			"Metal"
		)
		local hx, hz = x + dx * 5, z + dz * 5
		add("lampHead", "Lights", nil, hx, poleTop - 0.65, hz, if alongX then 2.2 else 1.2, 0.5, if alongX then 1.2 else 2.2, lampMetal, "Metal")
		local lens = add(
			"lampLens",
			"Lights",
			nil,
			hx,
			poleTop - 0.975,
			hz,
			if alongX then 1.6 else 0.8,
			0.15,
			if alongX then 0.8 else 1.6,
			rgb(138, 138, 128),
			"SmoothPlastic"
		)
		lens.night = { material = "Neon", color = rgb(255, 213, 154) }
		lens.light = true
	end

	-- Blocks -------------------------------------------------------------------------
	local parkSet = { ["1,1"] = true, ["4,4"] = true, ["1,4"] = true, ["4,1"] = true }
	local depotKey, policeKey = "0,1", "5,4"
	local depotPos, policePos = vec(0, 0, 0), vec(0, 0, 0)
	local drops: { Vec } = {}
	local paths: { { Vec } } = {}

	local function isDown(i: number): boolean
		return i == mid - 1 or i == mid
	end

	for i = 0, n - 1 do
		for j = 0, n - 1 do
			local bx, bz = blockC(i), blockC(j)
			local key = i .. "," .. j
			local g = "Block_" .. i .. "_" .. j
			if parkSet[key] then
				park(g, bx, bz)
			elseif key == depotKey then
				depotPos = depot(g, bx, bz)
			elseif key == policeKey then
				policePos = police(g, bx, bz)
			else
				local downtown = isDown(i) and isDown(j)
				-- the avenue side of an avenue block (nil if none)
				local aveFace: string? = nil
				if not downtown then
					if i == mid - 1 then
						aveFace = "+x"
					elseif i == mid then
						aveFace = "-x"
					elseif j == mid - 1 then
						aveFace = "+z"
					elseif j == mid then
						aveFace = "-z"
					end
				end
				local dropDone = false
				for _, sx in { -1, 1 } do
					for _, sz in { -1, 1 } do
						local faceX = if sx > 0 then "+x" else "-x"
						local faceZ = if sz > 0 then "+z" else "-z"
						local face = if r.next() < 0.5 then faceX else faceZ
						local style: string?
						if downtown then
							style = if r.next() < 0.7 then "C" else "D"
						elseif aveFace and (aveFace == faceX or aveFace == faceZ) then
							face = aveFace
							style = if r.next() < 0.35 then "C" else "D"
						elseif r.next() < 0.2 then
							style = nil -- an empty lot (keeps the city near 90 buildings)
						else
							style = if r.next() < 0.4 then "B" else "A"
						end
						if style == nil then
							continue
						end
						local st = STYLES[style]
						local W = r.int(st.w[1], st.w[2])
						local D = r.int(st.d[1], st.d[2])
						-- front face 1 stud inside the lot edge, centred in the quadrant
						local depth = halfLot - 1 - D / 2
						local ox, oz
						if face == faceX then
							ox, oz = bx + sx * depth, bz + sz * halfLot / 2
						else
							ox, oz = bx + sx * halfLot / 2, bz + sz * depth
						end
						local shop = building(style, g, ox, oz, face, W, D)
						if shop and not dropDone then
							-- drop point on the sidewalk in front of the shop
							local walk = halfSlab - cfg.sidewalk / 2
							if face == faceX then
								table.insert(drops, vec(bx + sx * walk, SLAB_TOP, oz))
							else
								table.insert(drops, vec(ox, SLAB_TOP, bz + sz * walk))
							end
							dropDone = true
						end
					end
				end
			end
			for _, side in { "N", "E", "S", "W" } do
				lamp(bx, bz, side)
			end
			-- sidewalk loop around the block, in the middle of the sidewalk ring
			local w = halfSlab - cfg.sidewalk / 2
			table.insert(paths, {
				vec(bx - w, SLAB_TOP, bz - w),
				vec(bx, SLAB_TOP, bz - w),
				vec(bx + w, SLAB_TOP, bz - w),
				vec(bx + w, SLAB_TOP, bz),
				vec(bx + w, SLAB_TOP, bz + w),
				vec(bx, SLAB_TOP, bz + w),
				vec(bx - w, SLAB_TOP, bz + w),
				vec(bx - w, SLAB_TOP, bz),
			})
		end
	end

	-- Car points: kerbside in the outer lane, mid-segment, on 8 quiet roads.
	local carPoints: { Vec } = {}
	for _, k in { 1, n - 1 } do
		for _, s in { 1, n - 2 } do
			table.insert(carPoints, vec(roadC(k) + 15, 0, blockC(s)))
			table.insert(carPoints, vec(blockC(s), 0, roadC(k) + 15))
		end
	end

	-- Spawns: the sidewalk corners of the 4 downtown blocks at the centre crossing.
	local corner = roadW / 2 + cfg.sidewalk / 2
	local spawns = {
		vec(corner, SLAB_TOP, corner),
		vec(-corner, SLAB_TOP, corner),
		vec(corner, SLAB_TOP, -corner),
		vec(-corner, SLAB_TOP, -corner),
	}

	return {
		parts = parts,
		spawns = spawns,
		sidewalkPaths = paths,
		depot = depotPos,
		drops = drops,
		carPoints = carPoints,
		policeStation = policePos,
		centre = vec(0, 0, 0),
	}
end

return CityLayout
