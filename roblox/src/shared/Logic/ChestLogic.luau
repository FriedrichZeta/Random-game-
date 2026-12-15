-- Mystery weapon chest: odds, spin timing and the prop's geometry. Pure (no Roblox
-- APIs); tested with Lune in tests/ChestLogic.spec.luau. The server script
-- (src/server/Chest.server.luau) builds the parts with MapKit and runs the roll.

local ChestLogic = {}

-- Placeholder weapons (names only until the weapons task); weights sum to 100.
ChestLogic.WEAPONS = {
	{ name = "Pistol", weight = 22 },
	{ name = "Revolver", weight = 18 },
	{ name = "SMG", weight = 18 },
	{ name = "Shotgun", weight = 14 },
	{ name = "Assault Rifle", weight = 12 },
	{ name = "Sniper Rifle", weight = 8 },
	{ name = "Plasma Gun", weight = 5 },
	{ name = "Rocket Launcher", weight = 3 },
}

ChestLogic.SPIN_TIME = 3.5
ChestLogic.SPIN_STEPS = 22
ChestLogic.SHOW_TIME = 6
ChestLogic.COOLDOWN = 4
ChestLogic.LID_OPEN = 105 -- degrees the lid swings back on its hinge

-- South-east corner of the base plaza, just outside the diagonal sandbags, front facing
-- the centre. Clear of the avenue corridors, the spawn and zombie zones and the walk
-- paths (tests/ChestLogic.spec.luau checks it against the generated arena).
ChestLogic.PLACE = { x = 16, y = 0.2, z = -16, yaw = 135 }

-- Weighted pick. rng() returns a number in [0, 1). Never returns lastName unless it is
-- the only name. Returns nil for an empty list. Zero total weight picks evenly.
function ChestLogic.pick(rng: () -> number, weights: { { name: string, weight: number } }, lastName: string?): string?
	local pool = {}
	for _, w in weights do
		if w.name ~= lastName then
			table.insert(pool, w)
		end
	end
	if #pool == 0 then
		pool = weights
	end
	if #pool == 0 then
		return nil
	end
	local total = 0
	for _, w in pool do
		total += math.max(0, w.weight)
	end
	if total <= 0 then
		return pool[math.min(#pool, math.floor(rng() * #pool) + 1)].name
	end
	local r = rng() * total
	for _, w in pool do
		r -= math.max(0, w.weight)
		if r < 0 then
			return w.name
		end
	end
	return pool[#pool].name
end

-- Delays between the names on the roulette: strictly growing (weights 1 .. 4, rising
-- with the square of progress) and summing to total.
function ChestLogic.spinSchedule(total: number, steps: number): { number }
	local out = {}
	if steps <= 0 then
		return out
	end
	if steps == 1 then
		return { total }
	end
	local w, sum = {}, 0
	for i = 1, steps do
		local f = (i - 1) / (steps - 1)
		w[i] = 1 + 3 * f * f + 0.01 * f -- the small linear term keeps the first steps distinct
		sum += w[i]
	end
	for i = 1, steps do
		out[i] = total * w[i] / sum
	end
	return out
end

-- The names the roulette shows, one per step: weighted, never the same twice in a row,
-- ending on the winner (decided before the spin starts).
function ChestLogic.spinNames(rng: () -> number, weights, winner: string, steps: number): { string }
	local names = {}
	for i = 1, steps - 1 do
		local avoid = names[i - 1]
		local name = ChestLogic.pick(rng, weights, avoid)
		if i == steps - 1 and name == winner then
			-- the step before the winner must differ from both neighbours
			local rest = {}
			for _, w in weights do
				if w.name ~= winner and w.name ~= avoid then
					table.insert(rest, w)
				end
			end
			name = ChestLogic.pick(rng, rest, nil) or name
		end
		names[i] = name :: string
	end
	if steps >= 1 then
		names[steps] = winner
	end
	return names
end

---------------------------------------------------------------------------- geometry

-- 3x3 rotation helpers (row-major), R = Rx * Ry * Rz like CFrame.Angles.
local function rx(d)
	local c, s = math.cos(math.rad(d)), math.sin(math.rad(d))
	return { 1, 0, 0, 0, c, -s, 0, s, c }
end
local function ry(d)
	local c, s = math.cos(math.rad(d)), math.sin(math.rad(d))
	return { c, 0, s, 0, 1, 0, -s, 0, c }
end
local function mul(a, b)
	local o = {}
	for r = 0, 2 do
		for c = 1, 3 do
			o[r * 3 + c] = a[r * 3 + 1] * b[c] + a[r * 3 + 2] * b[3 + c] + a[r * 3 + 3] * b[6 + c]
		end
	end
	return o
end
local function apply(m, x, y, z)
	return m[1] * x + m[2] * y + m[3] * z, m[4] * x + m[5] * y + m[6] * z, m[7] * x + m[8] * y + m[9] * z
end
local function euler(m)
	local b = math.asin(math.clamp(m[3], -1, 1))
	local a, c
	if math.abs(m[3]) < 0.99999 then
		a = math.atan2(-m[6], m[9])
		c = math.atan2(-m[2], m[1])
	else
		a = math.atan2(m[8], m[5])
		c = 0
	end
	return { x = math.deg(a), y = math.deg(b), z = math.deg(c) }
end

local WOOD = { 58, 40, 28 }
local WOOD_DARK = { 46, 32, 23 }
local IRON = { 54, 52, 50 }
local IRON_RUST = { 84, 60, 44 }
local GLOW = { 255, 132, 48 }

-- Chest local frame: x along its 5-stud length, y up from its base, z depth with the
-- front at -z. The lid hinges on the back top edge, (0, 2, 1.4).
local HINGE = { 0, 2.0, 1.4 }

-- Each entry: name, local centre, size, local yaw (deg), colour, material, opts
local BODY = {
	{ "Body", { 0, 1.05, 0 }, { 4.8, 1.9, 2.8 }, 0, WOOD, "WoodPlanks" },
	{ "Plinth", { 0, 0.1, 0 }, { 5.1, 0.2, 3.1 }, 0, IRON, "Metal" },
	{ "Inside", { 0, 1.96, 0 }, { 4.4, 0.1, 2.4 }, 0, GLOW, "Neon", { decor = true, tr = 0.2 } },
	{ "Lock", { 0, 1.55, -1.45 }, { 0.6, 0.7, 0.12 }, 0, IRON_RUST, "CorrodedMetal", { decor = true } },
	{ "HandleL", { -2.47, 1.3, 0 }, { 0.15, 0.45, 0.9 }, 0, IRON, "Metal", { decor = true } },
	{ "HandleR", { 2.47, 1.3, 0 }, { 0.15, 0.45, 0.9 }, 0, IRON, "Metal", { decor = true } },
	-- the seam between body and lid glows faintly
	{ "GlowFront", { 0, 2.0, -1.43 }, { 4.6, 0.1, 0.1 }, 0, GLOW, "Neon", { decor = true, tr = 0.35 } },
	{ "GlowBack", { 0, 2.0, 1.43 }, { 4.6, 0.1, 0.1 }, 0, GLOW, "Neon", { decor = true, tr = 0.35 } },
	{ "GlowLeft", { -2.43, 2.0, 0 }, { 0.1, 0.1, 2.7 }, 0, GLOW, "Neon", { decor = true, tr = 0.35 } },
	{ "GlowRight", { 2.43, 2.0, 0 }, { 0.1, 0.1, 2.7 }, 0, GLOW, "Neon", { decor = true, tr = 0.35 } },
}
-- iron bands and corner irons on the body
for _, x in { -1.75, 0.0, 1.75 } do
	if x ~= 0 then
		table.insert(BODY, { "Band", { x, 1.05, -1.44 }, { 0.35, 1.9, 0.1 }, 0, IRON, "Metal", { decor = true } })
	end
	table.insert(BODY, { "Band", { x, 1.05, 1.44 }, { 0.35, 1.9, 0.1 }, 0, IRON, "Metal", { decor = true } })
end
for _, c in { { -1, -1 }, { 1, -1 }, { -1, 1 }, { 1, 1 } } do
	table.insert(BODY, { "Corner", { c[1] * 2.42, 1.05, c[2] * 1.42 }, { 0.3, 1.9, 0.3 }, 0, IRON_RUST, "CorrodedMetal", { decor = true } })
end

local LID = {
	{ "Lid", { 0, 2.3, 0 }, { 4.8, 0.6, 2.8 }, 0, WOOD_DARK, "WoodPlanks" },
	-- a shallow peaked top: two wedges meeting at the ridge (wedge full face at +z)
	{ "LidFront", { 0, 2.8, -0.7 }, { 4.8, 0.4, 1.4 }, 0, WOOD, "WoodPlanks", { shape = "Wedge" } },
	{ "LidBack", { 0, 2.8, 0.7 }, { 4.8, 0.4, 1.4 }, 180, WOOD, "WoodPlanks", { shape = "Wedge" } },
	{ "Ridge", { 0, 3.02, 0 }, { 4.9, 0.12, 0.3 }, 0, IRON, "Metal", { decor = true } },
}
for _, x in { -1.75, 0, 1.75 } do
	table.insert(LID, { "LidBand", { x, 2.3, -1.44 }, { 0.35, 0.6, 0.1 }, 0, IRON, "Metal", { decor = true } })
	table.insert(LID, { "LidBand", { x, 2.3, 1.44 }, { 0.35, 0.6, 0.1 }, 0, IRON, "Metal", { decor = true } })
end

-- Part specs (the RuinsLayout PartSpec format, kind "Props", model "MysteryChest") for
-- the chest at place = { x, y, z, yaw }, with the lid swung back lidAngle degrees.
-- Returns { parts, lightPart, promptPart, hinge = { pos, yaw } }; lid parts have lid = true.
function ChestLogic.parts(place, lidAngle: number)
	local world = ry(place.yaw)
	local lidRot = rx(lidAngle)
	local out = { parts = {} }
	local function emit(e, isLid)
		local lx, ly, lz = e[2][1], e[2][2], e[2][3]
		local m = ry(e[4])
		if isLid then
			-- rotate about the hinge line (local x through HINGE)
			local dx, dy, dz = apply(lidRot, lx - HINGE[1], ly - HINGE[2], lz - HINGE[3])
			lx, ly, lz = dx + HINGE[1], dy + HINGE[2], dz + HINGE[3]
			m = mul(lidRot, m)
		end
		local wx, wy, wz = apply(world, lx, ly, lz)
		local o = e[7] or {}
		local p = {
			kind = "Props",
			model = "MysteryChest",
			name = e[1],
			chest = true,
			lid = isLid or nil,
			pos = { x = place.x + wx, y = place.y + wy, z = place.z + wz },
			size = { x = e[3][1], y = e[3][2], z = e[3][3] },
			rot = euler(mul(world, m)),
			color = { r = e[5][1], g = e[5][2], b = e[5][3] },
			material = e[6],
			shape = o.shape or "Block",
			decor = o.decor or false,
			collide = not o.decor,
			transparency = o.tr,
		}
		table.insert(out.parts, p)
		if e[1] == "GlowFront" then
			out.lightPart = #out.parts
		elseif e[1] == "Body" then
			out.promptPart = #out.parts
		end
	end
	for _, e in BODY do
		emit(e, false)
	end
	for _, e in LID do
		emit(e, true)
	end
	local hx, hy, hz = apply(world, HINGE[1], HINGE[2], HINGE[3])
	out.hinge = { pos = { x = place.x + hx, y = place.y + hy, z = place.z + hz }, yaw = place.yaw }
	return out
end

-- The chest's warm glow: the spare 12th light, flickering like the base fires' embers.
ChestLogic.LIGHT = {
	name = "ChestGlow", kind = "point", color = { 255, 140, 60 }, brightness = 0.9, range = 10,
	shadows = false, flicker = true, mode = "ember",
}

return ChestLogic
