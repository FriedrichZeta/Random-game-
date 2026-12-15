--!strict
-- Server arrow geometry (look notes 5.8). Plain numbers so Lune can test it.
-- A player is hit when the arrow's step segment passes within RADIUS of the player's body axis
-- (the HRP centre from 1 stud below to 1 stud above): 0.6 for the arrow plus 0.5 for the body.

local ArrowMath = {}

ArrowMath.SPEED = 60
ArrowMath.RANGE = 70
ArrowMath.RADIUS = 1.1
ArrowMath.BODY_HALF = 1.0

local function dot(ax, ay, az, bx, by, bz)
	return ax * bx + ay * by + az * bz
end

-- Shortest distance between segments P0P1 and Q0Q1 (each given as 6 numbers).
function ArrowMath.segSeg(
	p0x: number, p0y: number, p0z: number, p1x: number, p1y: number, p1z: number,
	q0x: number, q0y: number, q0z: number, q1x: number, q1y: number, q1z: number
): number
	local ux, uy, uz = p1x - p0x, p1y - p0y, p1z - p0z
	local vx, vy, vz = q1x - q0x, q1y - q0y, q1z - q0z
	local wx, wy, wz = p0x - q0x, p0y - q0y, p0z - q0z
	local a, b, c = dot(ux, uy, uz, ux, uy, uz), dot(ux, uy, uz, vx, vy, vz), dot(vx, vy, vz, vx, vy, vz)
	local d, e = dot(ux, uy, uz, wx, wy, wz), dot(vx, vy, vz, wx, wy, wz)
	local D = a * c - b * b
	local sN, sD, tN, tD = 0, D, 0, D
	if D < 1e-9 then
		sN, sD, tN, tD = 0, 1, e, c
	else
		sN = b * e - c * d
		tN = a * e - b * d
		if sN < 0 then
			sN, tN, tD = 0, e, c
		elseif sN > sD then
			sN, tN, tD = sD, e + b, c
		end
	end
	if tN < 0 then
		tN = 0
		if -d < 0 then
			sN = 0
		elseif -d > a then
			sN = sD
		else
			sN, sD = -d, a
		end
	elseif tN > tD then
		tN = tD
		if -d + b < 0 then
			sN = 0
		elseif -d + b > a then
			sN = sD
		else
			sN, sD = -d + b, a
		end
	end
	local sc = if math.abs(sN) < 1e-9 then 0 else sN / sD
	local tc = if math.abs(tN) < 1e-9 or tD == 0 then 0 else tN / tD
	local dx = wx + sc * ux - tc * vx
	local dy = wy + sc * uy - tc * vy
	local dz = wz + sc * uz - tc * vz
	return math.sqrt(dot(dx, dy, dz, dx, dy, dz))
end

-- Does the step from (a) to (b) hit a body centred at (h)?
function ArrowMath.hits(
	ax: number, ay: number, az: number, bx: number, by: number, bz: number,
	hx: number, hy: number, hz: number
): boolean
	local r = ArrowMath.segSeg(ax, ay, az, bx, by, bz, hx, hy - ArrowMath.BODY_HALF, hz, hx, hy + ArrowMath.BODY_HALF, hz)
	return r <= ArrowMath.RADIUS
end

-- Distance flown after `elapsed` seconds, capped at the range.
function ArrowMath.flown(elapsed: number): number
	return math.min(ArrowMath.RANGE, math.max(0, elapsed) * ArrowMath.SPEED)
end

return ArrowMath
