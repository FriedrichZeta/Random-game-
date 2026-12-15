--!strict
-- Procedural animation for every rig (look notes 5.1 to 5.7): players (R15) and enemies, from the
-- replicated Action and ActionTick attributes. Poses are client-local Motor6D.Transform writes.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local AnimClip = require(Shared.Logic.AnimClip)
local AnimData = require(Shared.Logic.AnimData)
local RigMath = require(Shared.Logic.RigMath)
local RigData = require(Shared.Logic.RigData)
local Weapons = require(Shared.Logic.Weapons)
local Palette = require(Shared.Logic.Palette)
local Actions = require(script.Parent:WaitForChild("Actions"))
local Remotes = ReplicatedStorage:WaitForChild("Remotes")

local player = Players.LocalPlayer
local NEAR, MID = 45, 90
local PREDICT_TIMEOUT = 0.2

-- resolve every clip once per kind
local resolved: { [string]: { [string]: any } } = {}
for kind, data in { Player = AnimData.Player, Grunt = AnimData.Grunt, Archer = AnimData.Archer } do
	resolved[kind] = {}
	for name, clip in (data :: any).clips do
		resolved[kind][name] = AnimClip.resolve(clip, (data :: any).base)
	end
end
local idleClip = { Player = resolved.Player.Idle, Grunt = resolved.Grunt.Idle, Archer = resolved.Archer.Idle }

local function now(): number
	return workspace:GetServerTimeNow()
end

type Rig = {
	model: Model,
	kind: string,
	root: BasePart,
	motors: { [string]: Motor6D },
	pose: { [string]: { number } },
	loco: { [string]: { number } },
	act: { [string]: { number } },
	from: { [string]: { number } },
	blendStart: number,
	action: string,
	tick: number,
	walkClock: number,
	frame: number,
	isLocal: boolean,
	paused: number,
	pauseStart: number,
	pauseLen: number,
	-- enemies
	parts: { [string]: BasePart },
	colors: { [string]: Color3 },
	welds: { [string]: Weld },
	faded: boolean,
	dummyPivot: CFrame?,
}

local rigs: { [Model]: Rig } = {}

local MOTOR_ALIAS = { RootJoint = { "RootJoint", "Root" } }

local function findMotors(model: Model, names: { string }): { [string]: Motor6D }
	local found: { [string]: Motor6D } = {}
	local byName: { [string]: Motor6D } = {}
	for _, d in model:GetDescendants() do
		if d:IsA("Motor6D") then
			byName[d.Name] = d
		end
	end
	for _, j in names do
		for _, n in MOTOR_ALIAS[j] or { j } do
			if byName[n] then
				found[j] = byName[n]
				break
			end
		end
	end
	return found
end

local function track(model: Model, kind: string)
	if rigs[model] then
		return
	end
	local root = model:WaitForChild("HumanoidRootPart", 5) :: BasePart?
	if not root then
		return
	end
	local data = (AnimData :: any)[kind]
	local rig: Rig = {
		model = model,
		kind = kind,
		root = root,
		motors = findMotors(model, data.joints),
		pose = {},
		loco = {},
		act = {},
		from = {},
		blendStart = -math.huge,
		action = "",
		tick = 0,
		walkClock = 0,
		frame = math.random(0, 2),
		isLocal = model == player.Character,
		paused = 0,
		pauseStart = -math.huge,
		pauseLen = 0,
		parts = {},
		colors = {},
		welds = {},
		faded = false,
	}
	if kind ~= "Player" then
		for _, d in model:GetDescendants() do
			if d:IsA("BasePart") then
				rig.parts[d.Name] = d
				rig.colors[d.Name] = d.Color
			elseif d:IsA("Weld") then
				rig.welds[d.Name] = d
			end
		end
	end
	rigs[model] = rig
	local conn: RBXScriptConnection
	conn = model.AncestryChanged:Connect(function()
		if not model:IsDescendantOf(workspace) then
			rigs[model] = nil
			conn:Disconnect()
		end
	end)
end

-- the action to show: the server's, or the local prediction until the server answers
local function currentAction(rig: Rig): (string, number)
	local action = (rig.model:GetAttribute("Action") :: string?) or "Idle"
	local tick = (rig.model:GetAttribute("ActionTick") :: number?) or 0
	if rig.isLocal then
		local p = Actions.predicted
		if p then
			local arrived = (action == p.action and tick >= p.tick - 0.3) or tick >= p.tick
			if arrived or now() - p.tick >= PREDICT_TIMEOUT then
				Actions.predicted = nil -- follow the server: it answered, or no answer in 0.2 s (cancelled)
			else
				return p.action, p.tick
			end
		end
	end
	return action, tick
end

local function copyInto(dst: { [string]: { number } }, src: { [string]: { number } })
	for j, v in src do
		local d = dst[j]
		if d == nil then
			d = { 0, 0, 0, 0, 0, 0 }
			dst[j] = d
		end
		for k = 1, 6 do
			d[k] = v[k]
		end
	end
end

local function applyPose(rig: Rig, pose: { [string]: { number } })
	for j, motor in rig.motors do
		local v = pose[j]
		if v then
			motor.Transform = RigMath.transform(v)
		end
	end
end

---------------------------------------------------------------------------- enemy extras

local EMBER = Palette.C.EMBER -- the telegraph glow (low-poly style guide 3.11)
local GRUNT_RED = Color3.fromRGB(EMBER[1], EMBER[2], EMBER[3])
local HOT = GRUNT_RED

local function telegraph(rig: Rig, action: string, t: number)
	if rig.kind == "Grunt" then
		local head, eyes = rig.parts.ClubHead, rig.parts.Eyes
		local u = if action == "Windup" and t < 0.7 then math.clamp(t / 0.6, 0, 1) else 0
		if head then
			head.Color = rig.colors.ClubHead:Lerp(GRUNT_RED, u)
		end
		if eyes then
			eyes.Color = rig.colors.Eyes:Lerp(GRUNT_RED, u)
		end
	elseif rig.kind == "Archer" then
		local nock = rig.parts.NockHead
		if nock then
			local u = if action == "Draw" and t < 1.0 then math.clamp((t - 0.5) / 0.5, 0, 1) else 0
			nock.Color = rig.colors.NockHead:Lerp(HOT, u)
			nock.Material = if u > 0 then Enum.Material.Neon else Enum.Material.SmoothPlastic
		end
	end
end

local A = RigData.Archer
local BOW = CFrame.Angles(math.rad(A.bowAngles[1]), math.rad(A.bowAngles[2]), math.rad(A.bowAngles[3]))
local TIP = A.bowTip[1]

local function poseString(rig: Rig, d: number, nockVisible: boolean)
	local th = math.atan2(d, TIP)
	local len = math.sqrt(TIP * TIP + d * d)
	local z = A.restNock + d / 2
	local su, sl = rig.welds.StringUWeld, rig.welds.StringLWeld
	if su then
		su.C0 = BOW * CFrame.new(0, TIP / 2, z) * CFrame.Angles(-th, 0, 0)
		rig.parts.StringU.Size = Vector3.new(0.03, len, 0.03)
	end
	if sl then
		sl.C0 = BOW * CFrame.new(0, -TIP / 2, z) * CFrame.Angles(th, 0, 0)
		rig.parts.StringL.Size = Vector3.new(0.03, len, 0.03)
	end
	for _, name in { "NockShaft", "NockHead", "NockFletch" } do
		local w = rig.welds[name .. "Weld"]
		local p
		for _, spec in A.parts do
			if spec.name == name then
				p = spec
			end
		end
		if w and p then
			w.C0 = BOW
				* CFrame.new(p.offset[1], p.offset[2], p.offset[3] + d)
				* CFrame.Angles(math.rad(p.rot[1]), math.rad(p.rot[2]), math.rad(p.rot[3]))
			rig.parts[name].Transparency = if nockVisible then 0 else 1
		end
	end
end

local function jointCF(parent: CFrame, motor: Motor6D, v: { number }): CFrame
	return parent * motor.C0 * RigMath.transform(v) * motor.C1:Inverse()
end

-- The Archer's draw arm by IK (5.6), blended with its normal pose by the IK weight.
local function archerArm(rig: Rig, t: number, drawing: boolean)
	if not drawing then
		poseString(rig, 0, false)
		return
	end
	local w, mode, z, d = AnimData.archerDraw(t)
	poseString(rig, math.max(0, d), t < 1.0)
	if w <= 0 then
		return
	end
	local m = rig.motors
	if not (m.RootJoint and m.LeftShoulder and m.RightShoulder and m.RightElbow) then
		return
	end
	local root = rig.root.CFrame
	local torso = jointCF(root, m.RootJoint, rig.pose.RootJoint)
	local leftArm = jointCF(torso, m.LeftShoulder, rig.pose.LeftShoulder)
	local bow = leftArm * CFrame.new(0, -1.25, 0) * BOW
	local target
	if mode == "nock" then
		target = (bow * CFrame.new(0, 0, z)).Position
	else
		target = (bow * CFrame.new(0, 0, A.fullNock)).Position + root:VectorToWorldSpace(Vector3.new(0.35, 0.10, 0))
	end
	local pivot = torso * m.RightShoulder.C0
	local pole = (root * CFrame.new(A.ikPole[1], A.ikPole[2], A.ikPole[3])).Position
	local sT, eT = RigMath.drawArm(pivot, target, pole, A.upperBone, A.lowerBone)
	local base = RigMath.transform(rig.pose.RightShoulder)
	local baseE = RigMath.transform(rig.pose.RightElbow)
	m.RightShoulder.Transform = base:Lerp(sT, w)
	m.RightElbow.Transform = baseE:Lerp(eT, w)
end

local function fade(rig: Rig, action: string, t: number)
	if action == "Dead" and rig.kind ~= "Player" then
		local u = math.clamp((t - 2.2) / 0.6, 0, 1)
		if u > 0 or rig.faded then
			for _, p in rig.parts do
				if p.Name ~= "HumanoidRootPart" then
					p.LocalTransparencyModifier = u
				end
			end
			rig.faded = u > 0
		end
	elseif rig.faded then
		for _, p in rig.parts do
			p.LocalTransparencyModifier = 0
		end
		rig.faded = false
	end
end

---------------------------------------------------------------------------- per frame

local function step(rig: Rig, dt: number, camPos: Vector3)
	local dist = (rig.root.Position - camPos).Magnitude
	rig.frame += 1
	if dist > MID then
		return
	end
	if dist > NEAR and rig.frame % 3 ~= 0 then
		return
	end

	local action, tick = currentAction(rig)
	if tick ~= rig.tick or action ~= rig.action then
		copyInto(rig.from, rig.pose)
		rig.blendStart = os.clock()
		rig.action = action
		rig.tick = tick
		rig.paused = 0
		rig.pauseLen = 0
	end

	local t = now() - tick
	if rig.isLocal then
		-- hit-stop: the clip's clock stands still for a moment
		local p = math.clamp(now() - rig.pauseStart, 0, rig.pauseLen)
		t -= rig.paused + p
	end

	-- locomotion layer
	local vel = rig.root.AssemblyLinearVelocity
	local flatV = Vector3.new(vel.X, 0, vel.Z)
	local speed = flatV.Magnitude
	local data = (AnimData :: any)[rig.kind]
	if speed > 0.6 then
		local sign = if flatV:Dot(rig.root.CFrame.LookVector) < 0 then -1 else 1
		rig.walkClock += dt * sign
		copyInto(rig.loco, data.base)
		if rig.kind == "Player" then
			AnimData.playerWalk(speed, rig.walkClock, rig.loco)
		elseif rig.kind == "Grunt" then
			AnimData.gruntWalk(speed, rig.walkClock, rig.loco)
		else
			AnimData.archerWalk(speed, rig.walkClock, rig.loco)
		end
	else
		AnimClip.sample(idleClip[rig.kind], os.clock(), rig.loco)
	end

	-- action layer
	local clips = resolved[rig.kind]
	local clip = clips[action]
	local active = clip ~= nil and action ~= "Idle" and (t < clip.length or (clip :: any).hold or action == "Dead")
	if active then
		AnimClip.sample(clip, math.clamp(t, 0, clip.length), rig.act)
		if clip.drives then
			copyInto(rig.pose, rig.loco)
			for _, j in clip.drives do
				local v = rig.act[j]
				if v then
					rig.pose[j] = rig.pose[j] or { 0, 0, 0, 0, 0, 0 }
					for k = 1, 6 do
						rig.pose[j][k] = v[k]
					end
				end
			end
		else
			copyInto(rig.pose, rig.act)
		end
	else
		copyInto(rig.pose, rig.loco)
	end

	-- 0.06 s blend into a new clip
	local b = (os.clock() - rig.blendStart) / AnimClip.BLEND
	if b < 1 then
		AnimClip.blend(rig.from, rig.pose, AnimClip.EASE.SineOut(b), rig.pose)
	end

	applyPose(rig, rig.pose)

	if rig.kind ~= "Player" then
		telegraph(rig, action, t)
		fade(rig, action, t)
		if rig.kind == "Archer" then
			archerArm(rig, t, active and action == "Draw")
		end
	end
end

-- the training dummy rocks 8 degrees for 0.3 s when hit
local dummy: Model? = nil
local dummyPivot: CFrame? = nil
local function stepDummy()
	if not dummy then
		local arena = workspace:FindFirstChild("Arena")
		dummy = arena and arena:FindFirstChild("TrainingDummy", true) :: Model?
		if dummy then
			dummyPivot = (dummy :: Model):GetPivot()
		end
		return
	end
	local d = dummy :: Model
	local hitTick = d:GetAttribute("HitTick") :: number?
	if not hitTick then
		return
	end
	local e = now() - hitTick
	if e < 0.35 then
		local a = if e < 0.3 then math.rad(8) * math.sin(math.pi * e / 0.3) else 0
		local base = dummyPivot :: CFrame
		d:PivotTo(base * CFrame.new(0, -3.2, 0) * CFrame.Angles(a, 0, 0) * CFrame.new(0, 3.2, 0))
	end
end

RunService.RenderStepped:Connect(function(dt)
	local cam = workspace.CurrentCamera
	local camPos = if cam then cam.CFrame.Position else Vector3.zero
	for _, rig in rigs do
		if rig.root.Parent then
			step(rig, dt, camPos)
		end
	end
	stepDummy()
end)

-- hit-stop on the local player's own hits (look notes 4.4)
Remotes.HitFx.OnClientEvent:Connect(function(_pos, _amount, hit: number, attacker: number)
	if attacker ~= player.UserId or hit < 1 then
		return
	end
	local char = player.Character
	local rig = char and rigs[char]
	if rig then
		local t = now()
		if t - rig.pauseStart < rig.pauseLen then
			return -- already paused
		end
		rig.paused += rig.pauseLen
		rig.pauseStart = t
		local h = Weapons.hits(Actions.weapon())[hit]
		rig.pauseLen = if h then h.hitStop else 0.06
	end
end)

---------------------------------------------------------------------------- discovery

local function watchCharacter(p: Player)
	local function add(char: Model)
		task.spawn(track, char, "Player")
	end
	p.CharacterAdded:Connect(add)
	if p.Character then
		add(p.Character)
	end
end
Players.PlayerAdded:Connect(watchCharacter)
for _, p in Players:GetPlayers() do
	watchCharacter(p)
end

local enemies = workspace:WaitForChild("Enemies")
local function addEnemy(m: Instance)
	if m:IsA("Model") then
		local kind = m.Name
		if kind == "Grunt" or kind == "Archer" then
			task.spawn(track, m, kind)
		end
	end
end
enemies.ChildAdded:Connect(addEnemy)
for _, m in enemies:GetChildren() do
	addEnemy(m)
end
