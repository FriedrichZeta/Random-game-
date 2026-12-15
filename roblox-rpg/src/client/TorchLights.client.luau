-- The torch light pool (low-poly style guide 1.3): at most 4 PointLights, on Attachments under
-- Terrain, follow the torches nearest the camera; none casts shadows. Torch positions come
-- from the shared layout, so streaming does not matter.
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")

local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Shared")
local ArenaLayout = require(Shared.Logic.ArenaLayout)
local TorchPool = require(Shared.Logic.TorchPool)
local Palette = require(Shared.Logic.Palette)

local TownLayout = require(Shared.Logic.TownLayout)
local WorldLayout = require(Shared.Logic.WorldLayout)

-- the yard's torches, the town's lamps and the road's lanterns (lamps glow, with no fire), and the camp
-- fires and fort braziers (which carry their own flame position)
local torches = ArenaLayout.features().torches
for _, l in TownLayout.lights() do
	table.insert(torches, l)
end
for _, l in WorldLayout.generate(WorldLayout.SEED).lights do
	table.insert(torches, l)
end
local terrain = workspace:WaitForChild("Terrain")
local tweenInfo = TweenInfo.new(TorchPool.TWEEN, Enum.EasingStyle.Sine, Enum.EasingDirection.Out)

local function seq(a, b)
	return ColorSequence.new(a, b)
end
local function rgb(c: { number }): Color3
	return Color3.fromRGB(c[1], c[2], c[3])
end

local slots = {}
for i = 1, TorchPool.MAX_LIGHTS do
	local att = Instance.new("Attachment")
	att.Name = "TorchLight" .. i
	att.Position = Vector3.new(0, -50, 0)

	local light = Instance.new("PointLight")
	light.Color = rgb(Palette.LIGHT.TORCH_LIGHT)
	light.Brightness = TorchPool.BRIGHTNESS
	light.Range = TorchPool.LIGHT_RANGE
	light.Shadows = false
	light.Enabled = false
	light.Parent = att

	local fire = Instance.new("ParticleEmitter")
	fire.Rate = 8
	fire.Lifetime = NumberRange.new(0.5, 0.8)
	fire.Size = NumberSequence.new(0.8, 0.1)
	fire.Color = seq(rgb(Palette.C.FIRE), rgb(Palette.C.EMBER))
	fire.LightEmission = 1
	fire.Speed = NumberRange.new(2, 4)
	fire.EmissionDirection = Enum.NormalId.Top
	fire.SpreadAngle = Vector2.new(12, 12)
	fire.Transparency = NumberSequence.new(0.2, 1)
	fire.Enabled = false
	local fireAtt = Instance.new("Attachment")
	fireAtt.Name = "TorchFire" .. i
	fireAtt.Position = att.Position
	fire.Parent = fireAtt

	att.Parent = terrain
	fireAtt.Parent = terrain
	slots[i] = { att = att, fireAtt = fireAtt, light = light, fire = fire, torch = nil, phase = math.random() * 2 * math.pi }
end

-- The layout's light position is 0.3 above the flame and 1.0 into the yard; the fire sits
-- on the flame itself.
local function lightPos(torch)
	return Vector3.new(torch.x, torch.y, torch.z)
end
local function flamePos(torch)
	if torch.flame then
		return Vector3.new(torch.flame.x, torch.flame.y, torch.flame.z)
	end
	local inward
	if math.abs(torch.x) > math.abs(torch.z) then
		inward = Vector3.new(-math.sign(torch.x), 0, 0)
	else
		inward = Vector3.new(0, 0, -math.sign(torch.z))
	end
	return lightPos(torch) - Vector3.new(0, 0.3, 0) - inward
end

local function reassign()
	local cam = workspace.CurrentCamera
	if not cam then
		return
	end
	local p = cam.CFrame.Position
	local pick = TorchPool.pick(torches, p.X, p.Y, p.Z)
	local wanted = {}
	for rank, idx in pick do
		wanted[idx] = rank
	end
	-- keep slots already on a wanted torch, free the rest
	local free = {}
	for _, s in slots do
		if s.torch and wanted[s.torch] then
			wanted[s.torch] = nil
		else
			s.torch = nil
			table.insert(free, s)
		end
	end
	for idx in wanted do
		local s = table.remove(free)
		if not s then
			break
		end
		local first = not s.light.Enabled
		s.torch = idx
		local goal = lightPos(torches[idx])
		local fireGoal = flamePos(torches[idx])
		if first then
			s.att.Position = goal
			s.fireAtt.Position = fireGoal
		else
			TweenService:Create(s.att, tweenInfo, { Position = goal }):Play()
			-- the fire jumps (a travelling flame would look wrong); it is off while it moves
			s.fire:Clear()
			s.fireAtt.Position = fireGoal
		end
	end
	local rankOf = {}
	for rank, idx in pick do
		rankOf[idx] = rank
	end
	for _, s in slots do
		local on = s.torch ~= nil
		s.light.Enabled = on
		s.fire.Enabled = on and not torches[s.torch].lamp
		s.light.Shadows = on and TorchPool.hasShadow(rankOf[s.torch] or 99)
	end
end

local acc, flickAcc, clock = 0, 0, 0
RunService.Heartbeat:Connect(function(dt)
	clock += dt
	acc += dt
	flickAcc += dt
	if acc >= TorchPool.REASSIGN then
		acc = 0
		reassign()
	end
	if flickAcc >= 0.05 then
		flickAcc = 0
		for _, s in slots do
			if s.torch then
				local b, r = TorchPool.flicker(clock, s.phase)
				s.light.Brightness = b
				s.light.Range = r
			end
		end
	end
end)
reassign()
