--!strict
-- Rig maths shared by the client animator and the Lune specs (look notes 5.1 and 5.6).
-- Uses the Roblox CFrame and Vector3 types; under Lune the spec calls RigMath.bind(require("@lune/roblox")).

local CF: any = CFrame
local V3: any = Vector3

local RigMath = {}

function RigMath.bind(lib: any)
	CF = lib.CFrame
	V3 = lib.Vector3
end

-- Motor6D.Transform for one joint value {rx, ry, rz, ox, oy, oz} (degrees, studs).
function RigMath.transform(v: { number }): any
	return CF.new(v[4] or 0, v[5] or 0, v[6] or 0) * CF.Angles(math.rad(v[1]), math.rad(v[2]), math.rad(v[3]))
end

-- Part1 = Part0 * C0 * Transform * C1:Inverse()
function RigMath.joint(part0: any, c0: any, transform: any, c1: any): any
	return part0 * c0 * transform * c1:Inverse()
end

-- Two-bone IK. S: shoulder, T: target, a and b: bone lengths, pole: a world point the elbow bends towards.
-- Returns the elbow and hand points (the hand is T unless T is out of reach).
function RigMath.twoBone(S: any, T: any, a: number, b: number, pole: any): (any, any)
	local v = T - S
	local dist = v.Magnitude
	local d = math.clamp(dist, math.abs(a - b) + 1e-3, a + b - 1e-3)
	local dr = if dist > 1e-6 then v.Unit else V3.new(0, -1, 0)
	local cosA = math.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)
	local sinA = math.sqrt(1 - cosA * cosA)
	local n = pole - S
	n = n - dr * n:Dot(dr)
	if n.Magnitude < 1e-6 then
		n = V3.new(0, 0, -1)
	end
	n = n.Unit
	local E = S + dr * (a * cosA) + n * (a * sinA)
	local H = S + dr * d
	return E, H
end

-- Draw-arm transforms (5.6). pivot = Torso.CFrame * RightShoulder.C0 in world space.
-- The upper arm's -Y points at the elbow, its -Z towards the forearm; the elbow bends about X.
function RigMath.drawArm(pivot: any, target: any, pole: any, a: number, b: number): (any, any, any, any)
	local S = pivot.Position
	local E, H = RigMath.twoBone(S, target, a, b, pole)
	local ydn = (E - S).Unit
	local f = (H - E).Unit
	local mz = f - ydn * f:Dot(ydn)
	if mz.Magnitude < 1e-6 then
		mz = V3.new(0, 0, -1)
	end
	mz = mz.Unit
	local Y = -ydn
	local Z = -mz
	local X = Y:Cross(Z)
	local upper = CF.fromMatrix(V3.new(0, 0, 0), X, Y, Z)
	local shoulderT = pivot.Rotation:Inverse() * upper
	local e = math.deg(math.acos(math.clamp(ydn:Dot(f), -1, 1)))
	local elbowT = CF.Angles(math.rad(e), 0, 0)
	return shoulderT, elbowT, E, H
end

return RigMath
