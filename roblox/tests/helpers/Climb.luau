-- Jump reachability over the generated parts, for the look-notes §7 edge test.
--
-- Every visible collidable part is a node: its footprint is its world bounding box, and
-- its standing face (the face pointing most upward) spans low..high. A player starts on
-- the ground inside the arena (any node whose low point is within a jump), and can move
-- from node a to node b when b.low is at most a jump above a.high and the footprints are
-- within the distance a running jump carries (WalkSpeed 16, JumpHeight 7.2, gravity
-- 196.2). This over-approximates what a player can reach, which is the safe direction.
local M = {}
local JUMP = 7.2 -- default Humanoid JumpHeight
local SPEED = 16
local GRAV = 196.2

local function matrix(rot)
	local a, b, c = math.rad(rot.x), math.rad(rot.y), math.rad(rot.z)
	local ca, sa, cb, sb, cc, sc = math.cos(a), math.sin(a), math.cos(b), math.sin(b), math.cos(c), math.sin(c)
	return {
		cb * cc, -cb * sc, sb,
		ca * sc + sa * sb * cc, ca * cc - sa * sb * sc, -sa * cb,
		sa * sc - ca * sb * cc, sa * cc + ca * sb * sc, ca * cb,
	}
end

function M.node(p)
	local m = matrix(p.rot)
	local h = { p.size.x / 2, p.size.y / 2, p.size.z / 2 }
	local x1, x2, z1, z2, y2 = math.huge, -math.huge, math.huge, -math.huge, -math.huge
	-- the face whose normal points most upward is the standing face
	local up, best = 1, -1
	for k = 1, 3 do
		if math.abs(m[3 + k]) > best then
			best, up = math.abs(m[3 + k]), k
		end
	end
	local upSign = if m[3 + up] >= 0 then 1 else -1
	local low, high = math.huge, -math.huge
	for _, sx in { -1, 1 } do
		for _, sy in { -1, 1 } do
			for _, sz in { -1, 1 } do
				local l = { sx * h[1], sy * h[2], sz * h[3] }
				local wx = m[1] * l[1] + m[2] * l[2] + m[3] * l[3] + p.pos.x
				local wy = m[4] * l[1] + m[5] * l[2] + m[6] * l[3] + p.pos.y
				local wz = m[7] * l[1] + m[8] * l[2] + m[9] * l[3] + p.pos.z
				x1, x2, z1, z2 = math.min(x1, wx), math.max(x2, wx), math.min(z1, wz), math.max(z2, wz)
				y2 = math.max(y2, wy)
				if ({ sx, sy, sz })[up] == upSign then
					low, high = math.min(low, wy), math.max(high, wy)
				end
			end
		end
	end
	return { part = p, x1 = x1, x2 = x2, z1 = z1, z2 = z2, low = low, high = math.max(high, y2) }
end

local function gap(a, b)
	local dx = math.max(0, a.x1 - b.x2, b.x1 - a.x2)
	local dz = math.max(0, a.z1 - b.z2, b.z1 - a.z2)
	return math.sqrt(dx * dx + dz * dz)
end

-- how far a running jump carries when it lands dh higher
local function reach(dh)
	if dh > JUMP then
		return -1
	end
	local v0 = math.sqrt(2 * GRAV * JUMP)
	local t = (v0 + math.sqrt(math.max(0, v0 * v0 - 2 * GRAV * math.max(dh, 0)))) / GRAV
	return SPEED * t
end

function M.isBarrier(p, n)
	if n.high < 14 then
		return false
	end
	return p.kind == "Edge" or (p.tag == "wall" and p.model ~= nil and string.sub(p.model, 1, 5) == "Alley")
end

-- Returns nodes, reachable flags, barrier list.
function M.solve(layout)
	local nodes = {}
	for _, p in layout.parts do
		if p.collide and (p.transparency or 0) < 1 then
			table.insert(nodes, M.node(p))
		end
	end
	local reached, queue, parent = {}, {}, {}
	for i, n in nodes do
		local inArena = n.x1 < 136 and n.x2 > -136 and n.z1 < 136 and n.z2 > -136
		if inArena and n.low <= JUMP then
			reached[i] = true
			table.insert(queue, i)
		end
	end
	local head = 1
	while head <= #queue do
		local a = nodes[queue[head]]
		head += 1
		for j, b in nodes do
			if not reached[j] then
				local r = reach(b.low - a.high)
				if r >= 0 and gap(a, b) <= r then
					reached[j] = true
					parent[j] = queue[head - 1]
					table.insert(queue, j)
				end
			end
		end
	end
	return nodes, reached, parent
end

-- Look notes §7: wall tops stay >= 15 above any surface a player can stand on within
-- 10 studs. A wall's top is the highest barrier part over its footprint (the column).
function M.violations(layout)
	local nodes, reached = M.solve(layout)
	local barriers = {}
	for i, n in nodes do
		if M.isBarrier(n.part, n) then
			table.insert(barriers, i)
		end
	end
	local colTop = {}
	for _, i in barriers do
		local t = nodes[i].high
		for _, j in barriers do
			if gap(nodes[i], nodes[j]) <= 0 then
				t = math.max(t, nodes[j].high)
			end
		end
		colTop[i] = t
	end
	local out = {}
	for i, n in nodes do
		if reached[i] then
			for _, j in barriers do
				local b = nodes[j]
				if gap(n, b) <= 10 and colTop[j] - n.high < 15 then
					table.insert(out, string.format("%s %s top %.1f at (%.0f,%.0f) is %.1f below wall %s top %.1f",
						n.part.kind, tostring(n.part.model or n.part.name), n.high, (n.x1 + n.x2) / 2, (n.z1 + n.z2) / 2,
						colTop[j] - n.high, tostring(b.part.model or b.part.kind), colTop[j]))
					break
				end
			end
		end
	end
	return out
end

return M
