--!strict
-- R15 townsfolk rigs (docs/superpowers/specs/2026-12-15-rpg-world-and-content.md, "People").
local NpcRig = require("../src/shared/Logic/NpcRig")
local TownLayout = require("../src/shared/Logic/TownLayout")

local R15 = {
	"LowerTorso", "UpperTorso", "Head", "LeftUpperArm", "LeftLowerArm", "LeftHand", "RightUpperArm",
	"RightLowerArm", "RightHand", "LeftUpperLeg", "LeftLowerLeg", "LeftFoot", "RightUpperLeg", "RightLowerLeg",
	"RightFoot",
}
local JOINTS = {
	Root = true, Waist = true, Neck = true, LeftShoulder = true, LeftElbow = true, LeftWrist = true,
	RightShoulder = true, RightElbow = true, RightWrist = true, LeftHip = true, LeftKnee = true, LeftAnkle = true,
	RightHip = true, RightKnee = true, RightAnkle = true,
}

local function everyLook(): { any }
	local looks = {}
	for _, n in TownLayout.NPCS do
		table.insert(looks, n.look)
	end
	-- every extra and hair style on a plain body, in groups, so each one is built at least once
	for _, style in { "short", "long", "bun", "bald", "spiky" } do
		table.insert(looks, { skin = { 200, 150, 110 }, shirt = { 90, 90, 90 }, pants = { 60, 60, 60 }, hair = { style = style }, extras = {} })
	end
	for i = 1, #NpcRig.EXTRAS, 4 do
		local extras = {}
		for j = i, math.min(i + 3, #NpcRig.EXTRAS) do
			table.insert(extras, NpcRig.EXTRAS[j])
		end
		table.insert(looks, { skin = { 200, 150, 110 }, shirt = { 90, 90, 90 }, pants = { 60, 60, 60 }, extras = extras })
	end
	return looks
end

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	describe("NpcRig", function()
		it("builds the 15 R15 body parts on the R15 joints, each once", function()
			local parts = NpcRig.build(TownLayout.NPCS[1].look)
			local byName = {}
			for _, p in parts do
				expect(byName[p.name]).toBe(nil)
				byName[p.name] = p
			end
			for _, name in R15 do
				local p = byName[name]
				expect(p ~= nil).toBe(true)
				expect(JOINTS[p.joint.name]).toBe(true)
				expect(p.joint.parent == "HumanoidRootPart" or byName[p.joint.parent] ~= nil).toBe(true)
			end
		end)

		it("puts each joint's pivot where its two parts meet", function()
			local parts = NpcRig.build({ skin = { 1, 1, 1 }, shirt = { 1, 1, 1 }, pants = { 1, 1, 1 } })
			local byName = {}
			for _, p in parts do
				byName[p.name] = p
			end
			byName.HumanoidRootPart = { offset = NpcRig.HRP.centre, size = NpcRig.HRP.size }
			local function within(p, v, slack)
				for i = 1, 3 do
					local half = p.size[i] / 2 + slack
					if math.abs(v[i] - p.offset[i]) > half then
						return false
					end
				end
				return true
			end
			for _, name in R15 do
				local p = byName[name]
				expect(within(p, p.joint.pivot, 0.06)).toBe(true)
				-- a shoulder pivots inside the arm, just off the torso's side
				expect(within(byName[p.joint.parent], p.joint.pivot, 0.5)).toBe(true)
			end
		end)

		it("stands on the ground: nothing below the feet, the head on top", function()
			for _, look in everyLook() do
				local s = look.build or 1
				local top = 0
				for _, p in NpcRig.build(look) do
					expect(p.offset[2] - p.size[2] / 2 >= -0.1 * s).toBe(true)
					top = math.max(top, p.offset[2] + p.size[2] / 2)
				end
				expect(top).toBeBetween(6 * s, 8.6 * s) -- a spear stands above the head
			end
		end)

		it("keeps every character within the part budget, with every extra welded to a body part", function()
			local body = {}
			for _, name in R15 do
				body[name] = true
			end
			for _, look in everyLook() do
				local parts = NpcRig.build(look)
				expect(#parts + 1 <= NpcRig.MAX_PARTS).toBe(true)
				for _, p in parts do
					expect(p.joint ~= nil or (p.on ~= nil and body[p.on] == true)).toBe(true)
					expect(#p.size).toBe(3)
					expect(#p.color).toBe(3)
				end
			end
		end)

		it("gives each townsperson a known idle and look", function()
			local idles = {}
			for _, s in NpcRig.IDLES do
				idles[s] = true
			end
			for _, n in TownLayout.NPCS do
				expect(idles[n.idle]).toBe(true)
				expect(n.look.skin ~= nil and n.look.shirt ~= nil and n.look.pants ~= nil).toBe(true)
				for _, e in n.look.extras do
					expect(table.find(NpcRig.EXTRAS, e) ~= nil).toBe(true)
				end
			end
		end)

		it("keeps every idle pose small, on real joints and smooth", function()
			for _, style in NpcRig.IDLES do
				local prev = NpcRig.idlePose(style, 0, 0.3)
				for i = 1, 400 do
					local tt = i / 60
					local pose = NpcRig.idlePose(style, tt, 0.3)
					for joint, a in pose do
						expect(JOINTS[joint]).toBe(true)
						for k = 1, 3 do
							expect(math.abs(a[k]) <= 110).toBe(true)
							local before = prev[joint] and prev[joint][k] or 0
							-- at most 12 degrees a frame at 60 fps, even in the hammer's strike
							expect(math.abs(a[k] - before) <= 12).toBe(true)
						end
					end
					prev = pose
				end
			end
		end)
	end)
end
