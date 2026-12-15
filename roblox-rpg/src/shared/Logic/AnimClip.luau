--!strict
-- Keyframe clip evaluator (look notes 5.1). Pure: numbers in, numbers out.
--
-- A pose maps a joint name to {rx, ry, rz, ox, oy, oz} (degrees, studs).
-- A clip is { length, loop?, keys = { { t, ease?, offsetEase?, base?, pose? } } }.
--   * The first key is the clip's start; at run time the client blends into the clip over BLEND seconds.
--   * A key with base = true puts every joint back to the base pose.
--   * Otherwise the joints a key names take the key's values (a missing offset is 0) and every other joint
--     keeps its value from the key before.
--   * Between keys the angles use the destination key's easing; the offsets use offsetEase when given.
--   * An angle step of more than 180 degrees is wrapped (the dodge roll's -360 back to 0).

local AnimClip = {}

AnimClip.BLEND = 0.06

local function backOut(t: number): number
	local c1 = 1.70158
	local c3 = c1 + 1
	return 1 + c3 * (t - 1) ^ 3 + c1 * (t - 1) ^ 2
end

AnimClip.EASE = {
	Linear = function(t: number): number
		return t
	end,
	SineInOut = function(t: number): number
		return -(math.cos(math.pi * t) - 1) / 2
	end,
	SineOut = function(t: number): number
		return math.sin(t * math.pi / 2)
	end,
	QuadOut = function(t: number): number
		return 1 - (1 - t) * (1 - t)
	end,
	QuadIn = function(t: number): number
		return t * t
	end,
	QuadInOut = function(t: number): number
		return if t < 0.5 then 2 * t * t else 1 - (-2 * t + 2) ^ 2 / 2
	end,
	CubicInOut = function(t: number): number
		return if t < 0.5 then 4 * t * t * t else 1 - (-2 * t + 2) ^ 3 / 2
	end,
	CubicOut = function(t: number): number
		return 1 - (1 - t) ^ 3
	end,
	BackOut = backOut,
}

export type Value = { number }
export type Pose = { [string]: Value }

local function copyValue(v: Value?): Value
	if v == nil then
		return { 0, 0, 0, 0, 0, 0 }
	end
	return { v[1] or 0, v[2] or 0, v[3] or 0, v[4] or 0, v[5] or 0, v[6] or 0 }
end

-- Resolves a clip against a base pose into full poses per key (done once per clip and base).
function AnimClip.resolve(clip: any, base: Pose): any
	local joints: { string } = {}
	local seen: { [string]: boolean } = {}
	local function add(j: string)
		if not seen[j] then
			seen[j] = true
			table.insert(joints, j)
		end
	end
	for j in base do
		add(j)
	end
	for _, key in clip.keys do
		if key.pose then
			for j in key.pose do
				add(j)
			end
		end
	end
	table.sort(joints)

	local poses = {}
	local current: Pose = {}
	for _, j in joints do
		current[j] = copyValue(base[j])
	end
	for i, key in clip.keys do
		local nextPose: Pose = {}
		for _, j in joints do
			if key.base or (i == 1 and not key.pose) then
				nextPose[j] = copyValue(base[j])
			elseif key.pose and key.pose[j] then
				nextPose[j] = copyValue(key.pose[j])
			else
				nextPose[j] = copyValue(current[j])
			end
		end
		-- wrap large angle steps (only the -360 to 0 kind)
		if i > 1 then
			for _, j in joints do
				local a, b = current[j], nextPose[j]
				for k = 1, 3 do
					local d = b[k] - a[k]
					if d > 180 then
						b[k] -= 360 * math.round(d / 360)
					elseif d < -180 then
						b[k] += 360 * math.round(-d / 360)
					end
				end
			end
		end
		table.insert(poses, nextPose)
		current = nextPose
	end

	local times, eases, oeases = {}, {}, {}
	for i, key in clip.keys do
		times[i] = key.t
		eases[i] = AnimClip.EASE[key.ease or "Linear"]
		oeases[i] = AnimClip.EASE[key.offsetEase or key.ease or "Linear"]
		assert(eases[i] and oeases[i], "unknown easing in clip")
	end
	return {
		length = clip.length,
		loop = clip.loop == true,
		joints = joints,
		times = times,
		eases = eases,
		oeases = oeases,
		poses = poses,
		drives = clip.drives,
	}
end

-- Samples a resolved clip at time t into out (a Pose; values are written in place).
function AnimClip.sample(r: any, t: number, out: Pose?): Pose
	local res: Pose = out or {}
	if r.loop and r.length > 0 then
		t = t % r.length
	end
	local times = r.times
	local n = #times
	local i = 2
	while i < n and t > times[i] do
		i += 1
	end
	local p0, p1
	local a, o = 1, 1
	if t <= times[1] then
		p0, p1, a, o = r.poses[1], r.poses[1], 0, 0
	elseif t >= times[n] then
		p0, p1, a, o = r.poses[n], r.poses[n], 1, 1
	else
		p0, p1 = r.poses[i - 1], r.poses[i]
		local span = times[i] - times[i - 1]
		local u = if span > 0 then (t - times[i - 1]) / span else 1
		a = r.eases[i](u)
		o = r.oeases[i](u)
	end
	for _, j in r.joints do
		local v0, v1 = p0[j], p1[j]
		local v = res[j]
		if v == nil then
			v = { 0, 0, 0, 0, 0, 0 }
			res[j] = v
		end
		for k = 1, 3 do
			v[k] = v0[k] + (v1[k] - v0[k]) * a
		end
		for k = 4, 6 do
			v[k] = v0[k] + (v1[k] - v0[k]) * o
		end
	end
	return res
end

-- out[j] = a[j] + (b[j] - a[j]) * w for every joint in b.
function AnimClip.blend(a: Pose, b: Pose, w: number, out: Pose): Pose
	for j, vb in b do
		local va = a[j]
		local v = out[j]
		if v == nil then
			v = { 0, 0, 0, 0, 0, 0 }
			out[j] = v
		end
		for k = 1, 6 do
			local x0 = if va then va[k] else 0
			v[k] = x0 + (vb[k] - x0) * w
		end
	end
	return out
end

return AnimClip
