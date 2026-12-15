--!strict
-- Axis signs, the Grunt club floor check and the Archer draw-arm IK (look notes 5.1, 3.5, 5.6).
-- Uses Lune's real CFrame maths.
local roblox = require("@lune/roblox")
local CFrame = roblox.CFrame
local Vector3 = roblox.Vector3

local RigMath = require("../src/shared/Logic/RigMath")
local RigData = require("../src/shared/Logic/RigData")
local AnimClip = require("../src/shared/Logic/AnimClip")
local AnimData = require("../src/shared/Logic/AnimData")
RigMath.bind(roblox)

local function v3(t: { number }): any
	return Vector3.new(t[1], t[2], t[3])
end

-- Poses a rig (Motor6D chain, HRP at the origin). joints: {name, part0, part1, c0, c1}.
-- pose: joint -> {rx, ry, rz, ox, oy, oz}, or joint -> CFrame (a solved Transform).
local function build(joints: { any }, pose: { [string]: any }): { [string]: any }
	local cfs: { [string]: any } = { HumanoidRootPart = CFrame.new() }
	local pending = table.clone(joints)
	while #pending > 0 do
		for i = #pending, 1, -1 do
			local j = pending[i]
			local p0 = cfs[j.part0]
			if p0 then
				local v = pose[j.name]
				local tr = if v == nil then CFrame.new() elseif typeof(v) == "CFrame" then v else RigMath.transform(v)
				cfs[j.part1] = RigMath.joint(p0, CFrame.new(v3(j.c0)), tr, CFrame.new(v3(j.c1)))
				table.remove(pending, i)
			end
		end
	end
	return cfs
end

-- Simplified R15 chain: no rotation in any C0 or C1, pivots rounded from the default block rig.
local R15 = {
	{ name = "RootJoint", part0 = "HumanoidRootPart", part1 = "LowerTorso", c0 = { 0, -0.2, 0 }, c1 = { 0, 0.3, 0 } },
	{ name = "Waist", part0 = "LowerTorso", part1 = "UpperTorso", c0 = { 0, 0.2, 0 }, c1 = { 0, -0.8, 0 } },
	{ name = "Neck", part0 = "UpperTorso", part1 = "Head", c0 = { 0, 0.8, 0 }, c1 = { 0, -0.5, 0 } },
	{ name = "RightShoulder", part0 = "UpperTorso", part1 = "RightUpperArm", c0 = { 1, 0.56, 0 }, c1 = { 0, 0.4, 0 } },
	{ name = "RightElbow", part0 = "RightUpperArm", part1 = "RightLowerArm", c0 = { 0, -0.33, 0 }, c1 = { 0, 0.26, 0 } },
	{ name = "RightWrist", part0 = "RightLowerArm", part1 = "RightHand", c0 = { 0, -0.5, 0 }, c1 = { 0, 0.125, 0 } },
	{ name = "LeftShoulder", part0 = "UpperTorso", part1 = "LeftUpperArm", c0 = { -1, 0.56, 0 }, c1 = { 0, 0.4, 0 } },
	{ name = "LeftElbow", part0 = "LeftUpperArm", part1 = "LeftLowerArm", c0 = { 0, -0.33, 0 }, c1 = { 0, 0.26, 0 } },
	{ name = "LeftWrist", part0 = "LeftLowerArm", part1 = "LeftHand", c0 = { 0, -0.5, 0 }, c1 = { 0, 0.125, 0 } },
	{ name = "RightHip", part0 = "LowerTorso", part1 = "RightUpperLeg", c0 = { 0.5, -0.2, 0 }, c1 = { 0, 0.42, 0 } },
	{ name = "RightKnee", part0 = "RightUpperLeg", part1 = "RightLowerLeg", c0 = { 0, -0.42, 0 }, c1 = { 0, 0.33, 0 } },
	{ name = "RightAnkle", part0 = "RightLowerLeg", part1 = "RightFoot", c0 = { 0, -0.55, 0 }, c1 = { 0, 0.1, 0 } },
}

type Rig = {
	joints: { any },
	waist: string,
	chest: string,
	lower: string,
	rightHand: (cfs: any) -> any,
	leftHand: (cfs: any) -> any,
	rightFoot: (cfs: any) -> any,
	head: (cfs: any) -> any,
	elbow: boolean,
}

local RIGS: { [string]: Rig } = {
	R15 = {
		joints = R15,
		waist = "Waist",
		chest = "UpperTorso",
		lower = "LowerTorso",
		rightHand = function(c)
			return c.RightHand.Position
		end,
		leftHand = function(c)
			return c.LeftHand.Position
		end,
		rightFoot = function(c)
			return c.RightFoot.Position
		end,
		head = function(c)
			return c.Head.Position
		end,
		elbow = true,
	},
	Grunt = {
		joints = RigData.Grunt.joints,
		waist = "RootJoint",
		chest = "Torso",
		lower = "Torso",
		rightHand = function(c)
			return (c.RightArm * CFrame.new(0, -1.35, 0)).Position
		end,
		leftHand = function(c)
			return (c.LeftArm * CFrame.new(0, -1.35, 0)).Position
		end,
		rightFoot = function(c)
			return (c.RightLeg * CFrame.new(0, -1.1, 0)).Position
		end,
		head = function(c)
			return c.Head.Position
		end,
		elbow = false,
	},
	Archer = {
		joints = RigData.Archer.joints,
		waist = "RootJoint",
		chest = "Torso",
		lower = "Torso",
		rightHand = function(c)
			return (c.RightLowerArm * CFrame.new(0, -0.625, 0)).Position
		end,
		leftHand = function(c)
			return (c.LeftArm * CFrame.new(0, -1.25, 0)).Position
		end,
		rightFoot = function(c)
			return (c.RightLeg * CFrame.new(0, -1.1, 0)).Position
		end,
		head = function(c)
			return c.Head.Position
		end,
		elbow = true,
	},
}

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	describe("Axis signs (5.1)", function()
		for name, rig in RIGS do
			local rest = build(rig.joints, {})
			it(name .. ": shoulder (60, 0, 0) swings the arm forward and up", function()
				local c = build(rig.joints, { RightShoulder = { 60, 0, 0 } })
				local hand = rig.rightHand(c)
				expect(hand.Z < -0.8).toBe(true)
				expect(hand.Y > rig.rightHand(rest).Y).toBe(true)
				if rig.elbow then
					local c2 = build(rig.joints, { RightShoulder = { 60, 0, 0 }, RightElbow = { 60, 0, 0 } })
					local h2 = rig.rightHand(c2)
					-- forward stays the same at 60/60 (sin 60 = sin 120), so "further forward" is checked as not behind
					expect(h2.Z <= hand.Z + 1e-3).toBe(true)
					expect(h2.Y > hand.Y).toBe(true)
				end
			end)
			it(name .. ": rz lifts each arm outwards", function()
				local c = build(rig.joints, { RightShoulder = { 0, 0, 60 }, LeftShoulder = { 0, 0, -60 } })
				expect(rig.rightHand(c).X > rig.rightHand(rest).X).toBe(true)
				expect(rig.leftHand(c).X < rig.leftHand(rest).X).toBe(true)
			end)
			it(name .. ": waist ry turns left, rx leans back", function()
				local c = build(rig.joints, { [rig.waist] = { 0, 30, 0 } })
				expect((c[rig.chest] * CFrame.new(0, 0, -1)).Position.X < 0).toBe(true)
				local c2 = build(rig.joints, { [rig.waist] = { 20, 0, 0 } })
				expect(rig.head(c2).Z > 0).toBe(true)
			end)
			it(name .. ": hip rx swings the leg forward; the root offset moves the body forward", function()
				local c = build(rig.joints, { RightHip = { 30, 0, 0 } })
				expect(rig.rightFoot(c).Z < 0).toBe(true)
				local c2 = build(rig.joints, { RootJoint = { 0, 0, 0, 0, 0, -0.9 } })
				expect(c2[rig.lower].Position.Z).toBeNear(-0.9, 1e-4)
			end)
		end
		it("R15: knee -40 bends backwards", function()
			local c = build(R15, { RightKnee = { -40, 0, 0 } })
			expect(c.RightFoot.Position.Z > 0).toBe(true)
		end)
	end)

	describe("Grunt club floor check (3.5)", function()
		local G = RigData.Grunt
		local FLOOR = G.feet
		local function clubLow(pose): number
			local c = build(G.joints, pose)
			local club = c.RightArm * CFrame.new(0, -1.35, 0)
				* CFrame.Angles(math.rad(G.clubAngles[1]), math.rad(G.clubAngles[2]), math.rad(G.clubAngles[3]))
			local low = math.huge
			local function pt(x: number, y: number, z: number)
				low = math.min(low, (club * Vector3.new(x, y, z)).Y)
			end
			pt(0, 0.30, 0)
			pt(0, -1.70, 0)
			for k = 0, 15 do
				local a = 2 * math.pi * k / 16
				pt(0.45 * math.cos(a), -1.28, 0.45 * math.sin(a))
				pt(0.45 * math.cos(a), -2.48, 0.45 * math.sin(a))
			end
			pt(0.70, -1.88, 0) -- spike tips (Spike1..3)
			pt(-0.70, -1.88, 0)
			pt(0, -1.88, 0.70)
			return low - FLOOR
		end
		local function worstClip(clip): number
			local r = AnimClip.resolve(clip, AnimData.Grunt.base)
			local worst = math.huge
			for i = 0, math.floor(clip.length * 100) do
				worst = math.min(worst, clubLow(AnimClip.sample(r, i / 100)))
			end
			return worst
		end
		it("keeps the club off the floor in Idle, Walk and the attack", function()
			expect(worstClip(AnimData.Grunt.clips.Idle)).toBeNear(0.97, 0.05)
			local walk = math.huge
			for i = 0, 99 do
				local pose = table.clone(AnimData.Grunt.base)
				AnimData.gruntWalk(8, i / 100, pose) -- one cycle per second at speed 8
				walk = math.min(walk, clubLow(pose))
			end
			expect(walk).toBeNear(0.58, 0.05)
			expect(worstClip(AnimData.Grunt.clips.Windup)).toBeNear(0.17, 0.05)
		end)
	end)

	describe("Archer draw-arm IK (5.6)", function()
		local A = RigData.Archer
		local bowPose = { LeftShoulder = { 105.4, 0, 23.6 } }
		local function bowFrame(c)
			local b = A.bowAngles
			return c.LeftArm * CFrame.new(0, -1.25, 0) * CFrame.Angles(math.rad(b[1]), math.rad(b[2]), math.rad(b[3]))
		end
		local rs: any
		for _, j in A.joints do
			if j.name == "RightShoulder" then
				rs = j
			end
		end
		local function solve(nock: number)
			local c = build(A.joints, bowPose)
			local target = (bowFrame(c) * CFrame.new(0, 0, nock)).Position
			local pivot = c.Torso * CFrame.new(v3(rs.c0))
			local pole = Vector3.new(A.ikPole[1], A.ikPole[2], A.ikPole[3])
			local sT, eT, E = RigMath.drawArm(pivot, target, pole, A.upperBone, A.lowerBone)
			local posed = build(A.joints, { LeftShoulder = bowPose.LeftShoulder, RightShoulder = sT, RightElbow = eT })
			local hand = (posed.RightLowerArm * CFrame.new(0, -0.625, 0)).Position
			local elbowPivot = (posed.RightUpperArm * CFrame.new(0, -0.60, 0)).Position
			return c, target, E, hand, elbowPivot
		end
		it("holds the bow grip in front of the chest", function()
			local c = build(A.joints, bowPose)
			local g = bowFrame(c).Position
			expect(g.X).toBeNear(-0.30, 0.01)
			expect(g.Y).toBeNear(1.25, 0.01)
			expect(g.Z).toBeNear(-1.81, 0.01)
		end)
		it("puts the elbow where the notes say and the hand on the string", function()
			local _, target, E, hand, elbowPivot = solve(A.restNock)
			expect(E.X).toBeNear(0.50, 0.02)
			expect(E.Y).toBeNear(1.02, 0.02)
			expect(E.Z).toBeNear(-0.81, 0.02)
			expect((hand - target).Magnitude).toBeNear(0, 1e-3)
			expect((elbowPivot - E).Magnitude).toBeNear(0, 1e-3)
			local _, target2, E2, hand2 = solve(A.fullNock)
			expect(E2.X).toBeNear(0.69, 0.02)
			expect(E2.Y).toBeNear(1.10, 0.02)
			expect(E2.Z).toBeNear(-0.89, 0.02)
			expect((hand2 - target2).Magnitude).toBeNear(0, 1e-3)
		end)
	end)

	describe("AnimClip", function()
		it("carries joints forward, resets on base keys and wraps the roll", function()
			local r = AnimClip.resolve(AnimData.Player.clips.Dodge, AnimData.Player.base)
			local p = AnimClip.sample(r, 0.40)
			expect(p.RootJoint[1]).toBeNear(-360, 1e-6)
			expect(p.Waist[1]).toBeNear(-30, 1e-6) -- held from the 0.05 key
			local e = AnimClip.sample(r, 0.45)
			expect(e.RootJoint[1]).toBeNear(-360, 1e-6) -- 0 wrapped to -360: no backwards spin
			expect(e.Waist[2]).toBeNear(-10, 1e-6)
			local mid = AnimClip.sample(r, 0.31)
			expect(mid.RootJoint[1]).toBeNear(-270, 1e-6)
		end)
		it("loops and eases", function()
			local r = AnimClip.resolve(AnimData.Player.clips.Idle, AnimData.Player.base)
			expect(AnimClip.sample(r, 1.2).Waist[1]).toBeNear(-3, 1e-6)
			expect(AnimClip.sample(r, 3.6).Waist[1]).toBeNear(-3, 1e-6)
			expect(AnimClip.sample(r, 0.6).Waist[1]).toBeNear(-1.5, 1e-6)
		end)
		it("matches the Grunt resolve pose at 0.65", function()
			local r = AnimClip.resolve(AnimData.Grunt.clips.Windup, AnimData.Grunt.base)
			local p = AnimClip.sample(r, 0.65)
			expect(p.RightShoulder[1]).toBeNear(165 - 155 * 0.75, 1e-6)
		end)
		it("pulls the string over the draw and snaps it back", function()
			local w0 = AnimData.archerDraw(0)
			expect(w0).toBe(0)
			local _, _, z, d = AnimData.archerDraw(1.0)
			expect(z).toBeNear(0.95, 1e-6)
			expect(d).toBeNear(0.493, 1e-3)
			local w, mode, _, d2 = AnimData.archerDraw(1.06)
			expect(mode).toBe("out")
			expect(w).toBe(1)
			expect(math.abs(d2) < 1e-6).toBe(true)
			expect((AnimData.archerDraw(1.30))).toBe(0)
		end)
	end)
end
