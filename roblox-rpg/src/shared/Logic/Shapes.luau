--!strict
-- Low-poly shapes built from Blocks and Wedges (docs/superpowers/specs/2026-12-15-rpg-lowpoly-style.md, 1.2),
-- the shadow rule (4.2) and the wedge geometry the specs check. Pure: no Roblox APIs. Rotations are degrees
-- for CFrame.Angles(rx, ry, rz), which is the matrix Rx * Ry * Rz.
--
-- Logic modules load it with
--   local Shapes = if script then require(script.Parent.Shapes) else (require :: any)("./Shapes")

local Shapes = {}

local rad, cos, sin, max = math.rad, math.cos, math.sin, math.max

-- The wedge direction, in ONE place. A WedgePart's full (tall) face is its Back (+Z); the slope faces Front
-- (-Z) and Top. CONE and TENT put each wedge's tall face toward the middle, so every roof, tower cone and
-- pine has its ridge or point on top. If they ever show a valley instead, the tall face is at -Z after all:
-- set this to 180 (it is added to the yaw of every CONE and TENT wedge, and nothing else).
Shapes.WEDGE_YAW = 0

-- A cube standing on a corner: its local diagonal (1, 1, -1) points straight up. Side s is 1.732 s tall.
Shapes.GEM = { 54.74, 45, 0 }

---------------------------------------------------------------------------- matrices

export type M3 = { number }

-- Rx(a) * Ry(b) * Rz(c), row major.
function Shapes.matrix(a: number, b: number, c: number): M3
	local ca, sa = cos(rad(a)), sin(rad(a))
	local cb, sb = cos(rad(b)), sin(rad(b))
	local cc, sc = cos(rad(c)), sin(rad(c))
	return {
		cb * cc, -cb * sc, sb,
		ca * sc + sa * sb * cc, ca * cc - sa * sb * sc, -sa * cb,
		sa * sc - ca * sb * cc, sa * cc + ca * sb * sc, ca * cb,
	}
end

-- Is a part's Y axis straight up (only turned about Y)?
function Shapes.upright(m: M3): boolean
	return math.abs(m[5] - 1) < 1e-6
end

---------------------------------------------------------------------------- the shadow rule (4.2)

-- CastShadow for a map part: off when its largest side is under 2 studs, when it lies flat on the ground
-- (size y at most 0.6 and not tilted), when it glows or is see-through, or when the caller says so (bushes,
-- flowers, road stones, floor slabs and overlays).
function Shapes.castShadow(sx: number, sy: number, sz: number, m: M3, material: string, transparency: number?, shadow: boolean?): boolean
	if shadow == false then
		return false
	end
	if max(sx, sy, sz) < 2 then
		return false
	end
	if sy <= 0.6 and Shapes.upright(m) then
		return false
	end
	if material == "Neon" or (transparency or 0) > 0 then
		return false
	end
	return true
end

---------------------------------------------------------------------------- compound shapes

-- A piece of a compound shape: centre offset from the shape's origin (x, y, z), yaw (degrees) and size.
export type Piece = { x: number, y: number, z: number, yaw: number, sx: number, sy: number, sz: number }

-- CONE(w, h): four wedges of (w, h, w / 2), their tall faces meeting on the axis. Origin: the middle of the
-- base. From the side a triangle, from above a four-pointed star.
function Shapes.cone(w: number, h: number): { Piece }
	local q, y, Y = w / 4, h / 2, Shapes.WEDGE_YAW
	return {
		{ x = 0, y = y, z = -q, yaw = 0 + Y, sx = w, sy = h, sz = w / 2 },
		{ x = 0, y = y, z = q, yaw = 180 + Y, sx = w, sy = h, sz = w / 2 },
		{ x = -q, y = y, z = 0, yaw = 90 + Y, sx = w, sy = h, sz = w / 2 },
		{ x = q, y = y, z = 0, yaw = -90 + Y, sx = w, sy = h, sz = w / 2 },
	}
end

-- TENT(L, h, d): the first two cone wedges, size (L, h, d / 2): a ridge roof along X, d deep, h high.
function Shapes.tent(L: number, h: number, d: number): { Piece }
	local q, y, Y = d / 4, h / 2, Shapes.WEDGE_YAW
	return {
		{ x = 0, y = y, z = -q, yaw = 0 + Y, sx = L, sy = h, sz = d / 2 },
		{ x = 0, y = y, z = q, yaw = 180 + Y, sx = L, sy = h, sz = d / 2 },
	}
end

-- HEX(a, H): three blocks (a, H, a * 1.732) at yaw 0, 60 and 120, a hexagonal prism of side a.
function Shapes.hex(a: number, H: number): { Piece }
	local out = {}
	for k = 0, 2 do
		table.insert(out, { x = 0, y = 0, z = 0, yaw = 60 * k, sx = a, sy = H, sz = a * 1.732 })
	end
	return out
end

---------------------------------------------------------------------------- wedge geometry

-- Which local Z face of a WedgePart is the full (tall) one: +1, the Back, as documented. WEDGE_YAW = 180
-- records that it proved to be -1 (the Front) in the game, so the geometry below follows the constant and
-- the specs check the same thing either way.
function Shapes.tallFaceZ(): number
	return if Shapes.WEDGE_YAW == 0 then 1 else -1
end

-- The six corners of a WedgePart spec ({ size, pos, rot } in the layout part shape) in world studs. The
-- bottom face is full; the top edge runs along the tall face (local +Z, the Back); the slope falls toward
-- the other side (local -Z, the Front) and faces Front and Top.
function Shapes.wedgeCorners(p: any): { { number } }
	local m = Shapes.matrix(p.rot.x, p.rot.y, p.rot.z)
	local hx, hy, hz = p.size.x / 2, p.size.y / 2, p.size.z / 2
	local t = Shapes.tallFaceZ() * hz
	local out = {}
	for _, c in {
		{ -hx, -hy, -hz }, { hx, -hy, -hz }, { -hx, -hy, hz }, { hx, -hy, hz }, -- the bottom
		{ -hx, hy, t }, { hx, hy, t }, -- the top edge, on the tall face
	} do
		local x, y, z = c[1], c[2], c[3]
		table.insert(out, {
			p.pos.x + m[1] * x + m[2] * y + m[3] * z,
			p.pos.y + m[4] * x + m[5] * y + m[6] * z,
			p.pos.z + m[7] * x + m[8] * y + m[9] * z,
		})
	end
	return out
end

return Shapes
