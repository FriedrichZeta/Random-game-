-- Tests for the pure ruined-city layout (src/shared/Logic/RuinsLayout.luau).
-- Geometry checks use each part's real rotation: rot is in degrees and MapKit builds
-- CFrame.new(pos) * CFrame.Angles(rad x, rad y, rad z), i.e. R = Rx * Ry * Rz.

local RuinsLayout = require("../src/shared/Logic/RuinsLayout")
local Climb = require("./helpers/Climb")

local HALF = 150
local WALK_CLEAR = 4 -- an 8-stud path: 4 each side of the walk line
local WALL_MIN = 14
-- Corridors (look notes §1) count every collidable part below y 9. Ground layers
-- (asphalt tiles, lifted slabs under 0.7, kerbs, sidewalks) are walked over, so a part
-- only counts once it rises above 0.75.
local STEP = 0.75
local HEAD = 9

local function matrix(rot)
	local a, b, c = math.rad(rot.x), math.rad(rot.y), math.rad(rot.z)
	local ca, sa, cb, sb, cc, sc = math.cos(a), math.sin(a), math.cos(b), math.sin(b), math.cos(c), math.sin(c)
	-- Rx(a) * Ry(b) * Rz(c), row-major
	return {
		cb * cc, -cb * sc, sb,
		ca * sc + sa * sb * cc, ca * cc - sa * sb * sc, -sa * cb,
		sa * sc - ca * sb * cc, sa * cc + ca * sb * sc, ca * cb,
	}
end

-- World-space axis-aligned bounds of a rotated box (conservative footprint).
local function bounds(p)
	local m = matrix(p.rot)
	local hx, hy, hz = p.size.x / 2, p.size.y / 2, p.size.z / 2
	local ex = math.abs(m[1]) * hx + math.abs(m[2]) * hy + math.abs(m[3]) * hz
	local ey = math.abs(m[4]) * hx + math.abs(m[5]) * hy + math.abs(m[6]) * hz
	local ez = math.abs(m[7]) * hx + math.abs(m[8]) * hy + math.abs(m[9]) * hz
	return {
		x1 = p.pos.x - ex, x2 = p.pos.x + ex,
		y1 = p.pos.y - ey, y2 = p.pos.y + ey,
		z1 = p.pos.z - ez, z2 = p.pos.z + ez,
	}
end

local function inside(p, m, x, y, z)
	local dx, dy, dz = x - p.pos.x, y - p.pos.y, z - p.pos.z
	-- local = M^T * d
	local lx = m[1] * dx + m[4] * dy + m[7] * dz
	local ly = m[2] * dx + m[5] * dy + m[8] * dz
	local lz = m[3] * dx + m[6] * dy + m[9] * dz
	return math.abs(lx) <= p.size.x / 2 and math.abs(ly) <= p.size.y / 2 and math.abs(lz) <= p.size.z / 2
end

local function rectDist(b, x1, x2, z1, z2)
	local dx = math.max(0, b.x1 - x2, x1 - b.x2)
	local dz = math.max(0, b.z1 - z2, z1 - b.z2)
	return math.sqrt(dx * dx + dz * dz)
end

local function obstacles(layout)
	local out = {}
	for _, p in layout.parts do
		if p.collide then
			local b = bounds(p)
			if b.y2 > STEP and b.y1 < HEAD then
				table.insert(out, { part = p, b = b })
			end
		end
	end
	return out
end

-- Flat top faces below y 1 (the ground layers): boxes with a local axis straight up,
-- and cylinders standing on end (discs). Each has a top height and a footprint.
local function groundFaces(layout)
	local faces = {}
	for _, p in layout.parts do
		if (p.transparency or 0) < 1 and p.shape ~= "Wedge" and p.shape ~= "CornerWedge" then
			local m = matrix(p.rot)
			local size = { p.size.x, p.size.y, p.size.z }
			for k = 1, 3 do
				if math.abs(m[3 + k]) > 0.99999 and (p.shape ~= "Cylinder" or k == 1) then
					local top = p.pos.y + size[k] / 2
					if top < 1 then
						local f = { p = p, top = top, x = p.pos.x, z = p.pos.z }
						if p.shape == "Cylinder" then
							f.r = size[2] / 2
						else
							f.ax = {}
							for j = 1, 3 do
								if j ~= k then
									table.insert(f.ax, { m[j], m[6 + j], size[j] / 2 })
								end
							end
						end
						table.insert(faces, f)
					end
				end
			end
		end
	end
	return faces
end

-- Do two flat faces overlap by more than a sliver (0.01)?
local function facesOverlap(a, b)
	if a.r and b.r then
		return (a.x - b.x) ^ 2 + (a.z - b.z) ^ 2 < (a.r + b.r - 0.01) ^ 2
	end
	if a.r then
		a, b = b, a
	end
	if b.r then
		-- disc against box: closest point of the box to the disc centre
		local dx, dz = b.x - a.x, b.z - a.z
		local d2 = 0
		for _, ax in a.ax do
			local t = dx * ax[1] + dz * ax[2]
			local over = math.abs(t) - ax[3]
			if over > 0 then
				d2 += over * over
			end
		end
		return d2 < (b.r - 0.01) ^ 2
	end
	for _, f in { a, b } do
		for _, ax in f.ax do
			local function span(g)
				local c = g.x * ax[1] + g.z * ax[2]
				local e = 0
				for _, h in g.ax do
					e += math.abs(h[1] * ax[1] + h[2] * ax[2]) * h[3]
				end
				return c - e, c + e
			end
			local a1, a2 = span(a)
			local b1, b2 = span(b)
			if math.min(a2, b2) - math.max(a1, b1) <= 0.01 then
				return false
			end
		end
	end
	return true
end

local function coplanarOverlaps(layout)
	local faces = groundFaces(layout)
	table.sort(faces, function(a, b)
		return a.top < b.top
	end)
	local out = {}
	for i = 1, #faces do
		local a = faces[i]
		local j = i + 1
		while j <= #faces and faces[j].top - a.top < 0.005 do
			local b = faces[j]
			if facesOverlap(a, b) then
				table.insert(out, string.format("%s %s and %s %s at top %.2f near (%.0f, %.0f)", a.p.material, tostring(a.p.model), b.p.material, tostring(b.p.model), a.top, a.x, a.z))
			end
			j += 1
		end
	end
	return out, #faces
end

local function fingerprint(layout)
	local acc, n = 0, 0
	for i, p in layout.parts do
		acc = (acc + i * (p.pos.x * 3.1 + p.pos.y * 5.7 + p.pos.z * 7.3 + p.size.x + p.rot.y + p.color.r)) % 1e9
		n += 1
	end
	return string.format("%d:%d:%d:%.4f", n, #layout.lights, #layout.fx, acc)
end

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect
	local cfg = RuinsLayout.defaultConfig()
	local layout = RuinsLayout.generate(7, cfg)
	local obs = obstacles(layout)

	describe("RuinsLayout", function()
		it("gives the same output for the same seed", function()
			local again = RuinsLayout.generate(7, RuinsLayout.defaultConfig())
			expect(fingerprint(again)).toBe(fingerprint(layout))
		end)

		it("gives a different scatter for a different seed", function()
			local other = RuinsLayout.generate(8, RuinsLayout.defaultConfig())
			expect(fingerprint(other) ~= fingerprint(layout)).toBe(true)
		end)

		it("stays within the part, light and fx budget", function()
			expect(#layout.parts).toBeBetween(3000, 4999)
			expect(#layout.lights).toBeBetween(1, 12)
			expect(#layout.fx).toBeBetween(1, 11) -- the 12th slot is the client dust (Task 3)
			local shadowed = 0
			for _, l in layout.lights do
				if l.shadows then
					shadowed += 1
				end
			end
			expect(shadowed).toBeBetween(0, 4)
		end)

		it("keeps every category under its look-notes cap (§12)", function()
			local n = {}
			for _, p in layout.parts do
				assert(cfg.budget[p.cat], "part without a budget category: " .. tostring(p.cat) .. " " .. tostring(p.model))
				n[p.cat] = (n[p.cat] or 0) + 1
			end
			for cat, cap in cfg.budget do
				if cat ~= "total" and (n[cat] or 0) > cap then
					error(string.format("%s has %d parts, cap %d", cat, n[cat], cap))
				end
			end
			-- the map total plus the 6 markers and the SpawnLocation MapKit adds
			expect(#layout.parts + 7).toBeBetween(0, cfg.budget.total)
		end)

		it("keeps every building under its part cap (§4)", function()
			local n = {}
			for _, p in layout.parts do
				if p.kind == "Buildings" and p.model then
					n[p.model] = (n[p.model] or 0) + 1
				end
			end
			for _, b in cfg.buildings do
				local c = n[b.name] or 0
				if c > cfg.caps[b.type] or c < 20 then
					error(string.format("%s has %d parts, cap %d", b.name, c, cfg.caps[b.type]))
				end
			end
			for _, f in cfg.facades do
				local c = n[f.name] or 0
				if c > cfg.caps.F or c < 15 then
					error(string.format("%s has %d parts, cap %d", f.name, c, cfg.caps.F))
				end
			end
		end)

		it("emits well-formed part specs", function()
			local allowed = {}
			for _, m in cfg.materials do
				allowed[m] = true
			end
			local kinds = { Ground = true, Buildings = true, Rubble = true, Wrecks = true, Edge = true, Props = true }
			local shapes = { Block = true, Wedge = true, CornerWedge = true, Cylinder = true }
			for _, p in layout.parts do
				assert(kinds[p.kind], "bad kind " .. tostring(p.kind))
				assert(shapes[p.shape], "bad shape " .. tostring(p.shape))
				assert(allowed[p.material], "material not allowed: " .. tostring(p.material))
				assert(p.size.x >= 0.1 and p.size.y >= 0.1 and p.size.z >= 0.1, "a dimension under 0.1")
				assert(p.size.x <= 2048 and p.size.y <= 2048 and p.size.z <= 2048, "size too big")
				for _, c in { p.color.r, p.color.g, p.color.b } do
					assert(c >= 0 and c <= 255, "colour out of range")
				end
				assert(p.pos.x == p.pos.x and p.rot.x == p.rot.x and p.rot.y == p.rot.y, "NaN")
				if math.max(p.size.x, p.size.y, p.size.z) < 2.5 then
					assert(not p.collide, "small parts must not collide")
				end
			end
		end)

		it("keeps every part inside the 300x300 arena", function()
			for _, p in layout.parts do
				local b = bounds(p)
				assert(b.x1 >= -HALF - 1.5 and b.x2 <= HALF + 1.5 and b.z1 >= -HALF - 1.5 and b.z2 <= HALF + 1.5,
					string.format("part outside arena at (%.1f, %.1f)", p.pos.x, p.pos.z))
			end
		end)

		it("places 4-6 zombie spawns within 25 studs of the edge", function()
			expect(#layout.markers.zombie).toBeBetween(4, 6)
			for _, z in layout.markers.zombie do
				local toEdge = HALF - math.max(math.abs(z.x), math.abs(z.z))
				expect(toEdge).toBeBetween(0, 25)
			end
		end)

		it("puts the base within 20 studs of the centre", function()
			local b = layout.markers.base
			expect(math.sqrt(b.x * b.x + b.z * b.z)).toBeBetween(0, 20)
			local s = layout.markers.spawn
			expect(math.sqrt(s.x * s.x + s.z * s.z)).toBeBetween(0, 20)
		end)

		it("has one walk line from the base to each zombie spawn", function()
			expect(#layout.walk).toBe(#layout.markers.zombie)
			for i, line in layout.walk do
				local first, last = line[1], line[#line]
				local z = layout.markers.zombie[i]
				expect(math.abs(first.x - layout.markers.base.x) + math.abs(first.z - layout.markers.base.z)).toBeNear(0, 0.01)
				expect(math.abs(last.x - z.x) + math.abs(last.z - z.z)).toBeNear(0, 0.01)
			end
		end)

		it("keeps an 8-stud path clear along every walk line", function()
			for li, line in layout.walk do
				for i = 1, #line - 1 do
					local a, b = line[i], line[i + 1]
					local x1, x2 = math.min(a.x, b.x), math.max(a.x, b.x)
					local z1, z2 = math.min(a.z, b.z), math.max(a.z, b.z)
					for _, o in obs do
						local d = rectDist(o.b, x1, x2, z1, z2)
						if d < WALK_CLEAR then
							error(string.format("walk %d seg %d blocked by %s %s at (%.1f, %.1f, %.1f), %.2f away",
								li, i, o.part.kind, o.part.model or "-", o.part.pos.x, o.part.pos.y, o.part.pos.z, d))
						end
					end
				end
			end
		end)

		it("keeps the clearance zones free of collidable parts (r 9 spawn, r 8 zombies)", function()
			local zones = { { layout.markers.spawn, cfg.markers.spawnRadius } }
			for _, z in layout.markers.zombie do
				table.insert(zones, { z, cfg.markers.zombieRadius })
			end
			for _, zn in zones do
				local pt, r = zn[1], zn[2]
				for _, p in layout.parts do
					if p.collide then
						local b = bounds(p)
						if b.y2 > 0.2 and b.y1 < 12 then
							local d = rectDist(b, pt.x, pt.x, pt.z, pt.z)
							if d < r then
								error(string.format("zone (%.0f, %.0f) r %d holds %s %s at (%.1f, %.1f), %.2f away",
									pt.x, pt.z, r, p.kind, p.model or "-", p.pos.x, p.pos.z, d))
							end
						end
					end
				end
			end
		end)

		it("puts the markers where the look notes say", function()
			local want = { Z1 = { 35, -127 }, Z2 = { -65, -127 }, Z3 = { 127, -35 }, Z4 = { -35, 127 }, Z5 = { -127, 35 } }
			for _, z in layout.markers.zombie do
				expect(z.x).toBeNear(want[z.name][1], 0.01)
				expect(z.z).toBeNear(want[z.name][2], 0.01)
				expect(z.y).toBeNear(3, 0.01)
			end
			expect(layout.markers.spawn.y).toBeNear(0.7, 0.01)
			expect(layout.markers.spawn.z).toBeNear(4, 0.01)
		end)

		it("keeps the corridors free of collidable parts below y 9", function()
			local rects = {
				{ -5, 5, -99, 99 }, { -99, 99, -5, 5 },
				{ -99, 99, -99, -91 }, { -99, 99, 91, 99 }, { -99, -91, -99, 99 }, { 91, 99, -99, 99 },
			}
			for _, al in cfg.alleys do
				local a, b = al.dir * 102, al.dir * 136
				if al.axis == "z" then
					table.insert(rects, { al.c - 4, al.c + 4, math.min(a, b), math.max(a, b) })
				else
					table.insert(rects, { math.min(a, b), math.max(a, b), al.c - 4, al.c + 4 })
				end
			end
			for _, o in obs do
				for _, r in rects do
					local b = o.b
					if b.x2 > r[1] and b.x1 < r[2] and b.z2 > r[3] and b.z1 < r[4] then
						error(string.format("%s %s at (%.1f, %.1f, %.1f) is in corridor %d..%d x %d..%d",
							o.part.kind, o.part.model or "-", o.part.pos.x, o.part.pos.y, o.part.pos.z, r[1], r[2], r[3], r[4]))
					end
				end
			end
		end)

		-- Visible ruins (not the invisible backstop) must close the arena: from every point
		-- of the perimeter, sampled every 2 studs, the way in toward the centre crosses a
		-- collidable part at least 14 tall.
		it("closes the edge with ruins at least 14 studs tall", function()
			local walls = {}
			for _, p in layout.parts do
				if p.collide and (p.transparency or 0) < 1 then
					local b = bounds(p)
					if b.y2 >= WALL_MIN and b.y1 <= 2 and math.max(math.abs(p.pos.x), math.abs(p.pos.z)) > 110 then
						table.insert(walls, { p = p, m = matrix(p.rot), b = b })
					end
				end
			end
			local samples = {}
			for s = -HALF, HALF, 2 do
				table.insert(samples, { s, -HALF })
				table.insert(samples, { s, HALF })
				table.insert(samples, { -HALF, s })
				table.insert(samples, { HALF, s })
			end
			for _, sp in samples do
				local px, pz = sp[1], sp[2]
				local len = math.sqrt(px * px + pz * pz)
				local ux, uz = -px / len, -pz / len
				local hit = false
				for d = 0, 30, 0.5 do
					local x, z = px + ux * d, pz + uz * d
					local here = {}
					for _, w in walls do
						if x >= w.b.x1 and x <= w.b.x2 and z >= w.b.z1 and z <= w.b.z2 then
							table.insert(here, w)
						end
					end
					-- the column at (x, z) must be solid from the ground up to 14
					local solid = #here > 0
					local y = 0.5
					while solid and y <= WALL_MIN do
						local any = false
						for _, w in here do
							if inside(w.p, w.m, x, y, z) then
								any = true
								break
							end
						end
						solid = any
						y += 0.5
					end
					if solid then
						hit = true
						break
					end
				end
				if not hit then
					error(string.format("the edge is open at (%d, %d)", px, pz))
				end
			end
		end)

		it("has the four invisible backstop walls", function()
			local n = 0
			for _, p in layout.parts do
				if p.transparency == 1 and p.collide and p.size.y >= 80 then
					n += 1
				end
			end
			expect(n).toBe(4)
		end)

		it("can't be walked out of (flood fill from the base)", function()
			-- 1-stud grid; a cell is blocked by any visible collidable part 14+ tall
			-- standing on the ground there.
			local N = 2 * HALF
			local blocked = {}
			for _, p in layout.parts do
				if p.collide and (p.transparency or 0) < 1 then
					local b = bounds(p)
					if b.y2 >= WALL_MIN and b.y1 <= 2 then
						local m = matrix(p.rot)
						for gx = math.max(0, math.floor(b.x1 + HALF)), math.min(N - 1, math.ceil(b.x2 + HALF)) do
							for gz = math.max(0, math.floor(b.z1 + HALF)), math.min(N - 1, math.ceil(b.z2 + HALF)) do
								local x, z = gx - HALF + 0.5, gz - HALF + 0.5
								if inside(p, m, x, 4, z) then
									blocked[gx * N + gz] = true
								end
							end
						end
					end
				end
			end
			local seen = {}
			local stack = { HALF * N + HALF }
			seen[stack[1]] = true
			local escaped = nil
			while #stack > 0 do
				local c = table.remove(stack)
				local gx, gz = c // N, c % N
				if gx == 0 or gz == 0 or gx == N - 1 or gz == N - 1 then
					escaped = { gx - HALF, gz - HALF }
					break
				end
				for _, d in { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } } do
					local n = (gx + d[1]) * N + (gz + d[2])
					if not seen[n] and not blocked[n] then
						seen[n] = true
						table.insert(stack, n)
					end
				end
			end
			if escaped then
				error(string.format("flood fill reached the edge at (%d, %d)", escaped[1], escaped[2]))
			end
		end)

		it("spaces ground layers so nothing z-fights", function()
			local L = cfg.groundLayers
			-- cobblestone shares 0.06 with the cracks: cracks are never placed in alleys
			local tops = { L.asphalt, L.scorch, L.centre, L.crack, L.paint, L.patch, L.puddle[1], L.puddle[2], L.puddle[3], L.plaza, L.plazaCrack, L.interior, L.ash, L.sidewalk, L.kerb }
			table.sort(tops)
			for i = 2, #tops do
				expect(tops[i] - tops[i - 1] >= 0.0199).toBe(true)
			end
		end)

		it("never puts two ground faces on the same height where they overlap", function()
			for _, seed in { 7, 1, 2, 3, 42, 99, 1234 } do
				local lay = if seed == 7 then layout else RuinsLayout.generate(seed, RuinsLayout.defaultConfig())
				local bad, n = coplanarOverlaps(lay)
				expect(n > 400).toBe(true) -- the check sees the ground layers
				if #bad > 0 then
					error(string.format("seed %d: %d coplanar overlaps, e.g. %s", seed, #bad, bad[1]))
				end
			end
		end)

		it("keeps cracks out of the alleys (look notes §3)", function()
			for _, p in layout.parts do
				if p.material == "Basalt" and p.kind == "Ground" then
					local b = bounds(p)
					for _, al in cfg.alleys do
						local l1 = if al.axis == "z" then b.x1 - al.c else b.z1 - al.c
						local l2 = if al.axis == "z" then b.x2 - al.c else b.z2 - al.c
						local r = if al.axis == "z" then p.pos.z * al.dir else p.pos.x * al.dir
						if l2 > -9 and l1 < 9 and r > 100 then
							error(string.format("crack at (%.1f, %.1f) in alley %s", p.pos.x, p.pos.z, al.name))
						end
					end
				end
			end
		end)

		it("keeps every pancake collapse 18-22 high (look notes §4 Type E)", function()
			for _, seed in { 7, 1, 2, 3, 42, 99, 1234 } do
				local lay = if seed == 7 then layout else RuinsLayout.generate(seed, RuinsLayout.defaultConfig())
				local names = { "E1" }
				for _, f in cfg.facades do
					if f.type == "E" then
						table.insert(names, f.name)
					end
				end
				for _, name in names do
					local top = 0
					for _, p in lay.parts do
						if p.model == name then
							top = math.max(top, bounds(p).y2)
						end
					end
					if top < 17.5 or top > 22.3 then
						error(string.format("seed %d: %s is %.1f high", seed, name, top))
					end
				end
			end
		end)

		it("keeps the wall tops 15 above anything a player can climb to within 10 studs (§7)", function()
			for _, seed in { 7, 1, 2, 3, 42, 99, 1234 } do
				local lay = if seed == 7 then layout else RuinsLayout.generate(seed, RuinsLayout.defaultConfig())
				local nodes, reached = Climb.solve(lay)
				local walls, onWall = 0, nil
				for i, n in nodes do
					if Climb.isBarrier(n.part, n) then
						walls += 1
						if reached[i] and not onWall then
							onWall = n
						end
					end
				end
				expect(walls > 300).toBe(true) -- the edge and alley walls are all seen
				if onWall then
					error(string.format("seed %d: a player can climb onto the %s wall at (%.0f, %.0f)", seed, tostring(onWall.part.model or onWall.part.kind), (onWall.x1 + onWall.x2) / 2, (onWall.z1 + onWall.z2) / 2))
				end
				local bad = Climb.violations(lay)
				if #bad > 0 then
					error(string.format("seed %d: %d surfaces too close below a wall top, e.g. %s", seed, #bad, bad[1]))
				end
			end
		end)

		it("holds the caps, corridors and zones for other seeds too", function()
			for _, seed in { 1, 2, 3, 42, 99, 1234 } do
				local lay = RuinsLayout.generate(seed, RuinsLayout.defaultConfig())
				local n, perModel = {}, {}
				for _, p in lay.parts do
					n[p.cat] = (n[p.cat] or 0) + 1
					if p.kind == "Buildings" and p.model then
						perModel[p.model] = (perModel[p.model] or 0) + 1
					end
				end
				for cat, cap in cfg.budget do
					assert(cat == "total" or (n[cat] or 0) <= cap, string.format("seed %d: %s over its cap", seed, cat))
				end
				assert(#lay.parts + 7 <= cfg.budget.total, "seed " .. seed .. ": over the total")
				for _, b in cfg.buildings do
					assert((perModel[b.name] or 0) <= cfg.caps[b.type], string.format("seed %d: %s over its cap", seed, b.name))
				end
				for _, f in cfg.facades do
					assert((perModel[f.name] or 0) <= cfg.caps.F, string.format("seed %d: %s over its cap", seed, f.name))
				end
				local o2 = obstacles(lay)
				for _, line in lay.walk do
					for i = 1, #line - 1 do
						local a, b = line[i], line[i + 1]
						for _, o in o2 do
							local d = rectDist(o.b, math.min(a.x, b.x), math.max(a.x, b.x), math.min(a.z, b.z), math.max(a.z, b.z))
							assert(d >= WALK_CLEAR, string.format("seed %d: walk blocked by %s at (%.1f, %.1f)", seed, o.part.model or o.part.kind, o.part.pos.x, o.part.pos.z))
						end
					end
				end
				local zones = { { lay.markers.spawn, cfg.markers.spawnRadius } }
				for _, z in lay.markers.zombie do
					table.insert(zones, { z, cfg.markers.zombieRadius })
				end
				for _, p in lay.parts do
					if p.collide then
						local b = bounds(p)
						if b.y2 > 0.2 and b.y1 < 12 then
							for _, zn in zones do
								assert(rectDist(b, zn[1].x, zn[1].x, zn[1].z, zn[1].z) >= zn[2], string.format("seed %d: zone crowded by %s", seed, p.model or p.kind))
							end
						end
					end
				end
				expect(#lay.lights).toBe(11)
				expect(#lay.fx).toBe(10)
			end
		end)

		it("names the five fire sources and attaches lights and fx to parts", function()
			local fires = 0
			for _, f in layout.fx do
				if f.fire then
					fires += 1
				end
				assert(f.part and layout.parts[f.part], "fx without a carrier part")
			end
			expect(fires).toBe(5)
			for _, l in layout.lights do
				assert(l.part and layout.parts[l.part], "light without a carrier part")
			end
		end)
	end)
end
