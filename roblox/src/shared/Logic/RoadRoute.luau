--!strict
-- Pure road-grid routing for police cars (plan Task 7). No Roblox globals, requires
-- nothing. Points are plain { x: number, z: number } tables in studs.
--
-- The city's roads are a full grid: road centre lines at the same coordinates
-- along X and Z (CityLayout roadC). A route goes intersection to intersection in an
-- L shape and ends at the road point nearest the target.
--
--   RoadRoute.lines(city) -> { number }         road centre coordinates
--   RoadRoute.snap(lines, x, z) -> P             nearest point on any road centre line
--   RoadRoute.path(lines, a, goal, preferX) -> { P }   intersections, then goal
--   RoadRoute.lane(points, offset) -> { P }      the same line, moved to the right
--                                                 (right-hand traffic)

export type P = { x: number, z: number }

local RoadRoute = {}

function RoadRoute.lines(city: any): { number }
	local pitch = city.slab + city.road
	local half = (city.blocks * pitch + city.road) / 2
	local out = {}
	for k = 0, city.blocks do
		table.insert(out, -half + city.road / 2 + k * pitch)
	end
	return out
end

-- Index of the line nearest v.
local function nearest(lines: { number }, v: number): number
	local best, bestD = 1, math.huge
	for i, c in lines do
		local d = math.abs(c - v)
		if d < bestD then
			best, bestD = i, d
		end
	end
	return best
end
RoadRoute.nearest = nearest

function RoadRoute.snap(lines: { number }, x: number, z: number): P
	local lo, hi = lines[1], lines[#lines]
	local cx = math.clamp(x, lo, hi)
	local cz = math.clamp(z, lo, hi)
	local lx = lines[nearest(lines, cx)] -- a road along Z at x = lx
	local lz = lines[nearest(lines, cz)] -- a road along X at z = lz
	if math.abs(lx - cx) <= math.abs(lz - cz) then
		return { x = lx, z = cz }
	end
	return { x = cx, z = lz }
end

-- Route from `a` to `goal` (a point on a road, from snap). preferX: the first leg
-- runs along X when it can (the car is on a road along X).
function RoadRoute.path(lines: { number }, a: P, goal: P, preferX: boolean): { P }
	local si, sj = nearest(lines, a.x), nearest(lines, a.z)
	-- the goal's road segment: the end nearer the start
	local gi, gj = nearest(lines, goal.x), nearest(lines, goal.z)
	local ti, tj
	if math.abs(lines[gi] - goal.x) < 0.5 then
		-- road along Z (x fixed): ends at rows below and above goal.z
		ti = gi
		local j0 = gj
		if lines[j0] > goal.z and j0 > 1 then
			j0 -= 1
		end
		local j1 = math.min(j0 + 1, #lines)
		tj = if math.abs(j0 - sj) <= math.abs(j1 - sj) then j0 else j1
	else
		tj = gj
		local i0 = gi
		if lines[i0] > goal.x and i0 > 1 then
			i0 -= 1
		end
		local i1 = math.min(i0 + 1, #lines)
		ti = if math.abs(i0 - si) <= math.abs(i1 - si) then i0 else i1
	end

	local nodes: { P } = {}
	local function push(i: number, j: number)
		local last = nodes[#nodes]
		local p = { x = lines[i], z = lines[j] }
		if not last or last.x ~= p.x or last.z ~= p.z then
			table.insert(nodes, p)
		end
	end
	push(si, sj)
	if preferX then
		push(ti, sj)
	else
		push(si, tj)
	end
	push(ti, tj)

	-- already past the first intersection, on the road toward the second: skip it
	if #nodes >= 2 then
		local n0, n1 = nodes[1], nodes[2]
		local along = (a.x - n0.x) * (n1.x - n0.x) + (a.z - n0.z) * (n1.z - n0.z)
		local onLine = if n0.x == n1.x then math.abs(a.x - n0.x) < 20 else math.abs(a.z - n0.z) < 20
		if along > 0 and onLine then
			table.remove(nodes, 1)
		end
	end
	-- the goal itself, unless it is the last intersection
	local last = nodes[#nodes]
	if math.abs(last.x - goal.x) > 0.5 or math.abs(last.z - goal.z) > 0.5 then
		table.insert(nodes, { x = goal.x, z = goal.z })
	end
	-- the goal lies on the segment just driven along: drop the overshoot node
	if #nodes >= 3 then
		local p, q, g = nodes[#nodes - 2], nodes[#nodes - 1], nodes[#nodes]
		local d1x, d1z = q.x - p.x, q.z - p.z
		local d2x, d2z = g.x - q.x, g.z - q.z
		if d1x * d2x + d1z * d2z < 0 and math.abs(d1x * d2z - d1z * d2x) < 1e-6 then
			table.remove(nodes, #nodes - 1)
		end
	end
	return nodes
end

-- Right of a direction (dx, dz) seen from above: facing -Z, right is +X.
local function right(dx: number, dz: number): (number, number)
	local m = math.sqrt(dx * dx + dz * dz)
	if m < 1e-9 then
		return 0, 0
	end
	return -dz / m, dx / m
end

function RoadRoute.lane(points: { P }, offset: number): { P }
	local n = #points
	if n < 2 then
		return table.clone(points)
	end
	local out: { P } = {}
	for k = 1, n do
		local rpx, rpz = 0, 0
		local rnx, rnz = 0, 0
		if k > 1 then
			rpx, rpz = right(points[k].x - points[k - 1].x, points[k].z - points[k - 1].z)
		end
		if k < n then
			rnx, rnz = right(points[k + 1].x - points[k].x, points[k + 1].z - points[k].z)
		end
		local ox, oz
		if k == 1 then
			ox, oz = rnx * offset, rnz * offset
		elseif k == n then
			ox, oz = rpx * offset, rpz * offset
		else
			local dot = rpx * rnx + rpz * rnz
			if dot < -0.5 then
				ox, oz = rnx * offset, rnz * offset -- a U-turn
			else
				-- the corner where the two moved lines meet
				ox, oz = (rpx + rnx) * offset / (1 + dot), (rpz + rnz) * offset / (1 + dot)
			end
		end
		table.insert(out, { x = points[k].x + ox, z = points[k].z + oz })
	end
	return out
end

return RoadRoute
