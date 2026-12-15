-- Four static target dummies on the open ground next to the base plaza, to test the guns
-- on: a block rig with a Humanoid (150 HP), tagged "Zombie". Positions come from
-- src/shared/Logic/DummyPlan.luau (checked against the generated map by a Lune test).
-- A dead dummy lies down and respawns 5 s later. Damage taken shows as floating numbers.

local CollectionService = game:GetService("CollectionService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")

local DummyPlan = require(ReplicatedStorage:WaitForChild("Shared").Logic.DummyPlan)

while not workspace:GetAttribute("MapReady") do
	workspace:GetAttributeChangedSignal("MapReady"):Wait()
end

local folder = Instance.new("Folder")
folder.Name = "Dummies"
folder.Parent = workspace

local SKIN = Color3.fromRGB(150, 160, 120)
local CLOTH = Color3.fromRGB(86, 92, 78)
local PANTS = Color3.fromRGB(60, 64, 70)

local function part(model: Model, name: string, size: Vector3, cf: CFrame, color: Color3): Part
	local p = Instance.new("Part")
	p.Name = name
	p.Size = size
	p.CFrame = cf
	p.Color = color
	p.Material = Enum.Material.SmoothPlastic
	p.Anchored = true -- a static target: nothing pushes it, nothing needs joints
	p.CanCollide = true
	p.CanQuery = true
	p.CanTouch = false
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Parent = model
	return p
end

-- ground height under (x, z): a ray straight down, ignoring the dummies themselves
local function groundY(x: number, z: number): number
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = { folder }
	local r = workspace:Raycast(Vector3.new(x, 30, z), Vector3.new(0, -60, 0), params)
	return if r then r.Position.Y else 0
end

local function damageLabel(head: Part)
	local gui = Instance.new("BillboardGui")
	gui.Name = "Damage"
	gui.Adornee = head
	gui.Size = UDim2.fromOffset(120, 80)
	gui.StudsOffsetWorldSpace = Vector3.new(0, 2.2, 0)
	gui.AlwaysOnTop = true
	gui.MaxDistance = 250
	gui.ResetOnSpawn = false
	gui.Parent = head
	-- three pooled labels, taken in turn
	local labels = {}
	for i = 1, 3 do
		local l = Instance.new("TextLabel")
		l.Name = "N" .. i
		l.BackgroundTransparency = 1
		l.Size = UDim2.fromScale(1, 0.4)
		l.Position = UDim2.fromScale(0, 0.6)
		l.Font = Enum.Font.GothamBold
		l.TextScaled = true
		l.TextColor3 = Color3.fromRGB(255, 226, 150)
		l.TextStrokeTransparency = 0.4
		l.TextTransparency = 1
		l.TextStrokeColor3 = Color3.fromRGB(20, 16, 12)
		l.Parent = gui
		table.insert(labels, l)
	end
	local nextLabel = 1
	return function(amount: number)
		local l = labels[nextLabel]
		nextLabel = nextLabel % #labels + 1
		l.Text = tostring(math.round(amount))
		l.Position = UDim2.fromScale(0, 0.6)
		l.TextTransparency = 0
		l.TextStrokeTransparency = 0.4
		local info = TweenInfo.new(0.7, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
		TweenService:Create(l, info, { Position = UDim2.fromScale(0, 0), TextTransparency = 1, TextStrokeTransparency = 1 }):Play()
	end
end

local function build(spec): Model
	local x, z = spec.x, spec.z
	local y = groundY(x, z)
	local base = CFrame.new(x, y, z) * CFrame.Angles(0, math.rad(180), 0) -- faces the plaza (south)
	local model = Instance.new("Model")
	model.Name = spec.name

	local function at(px: number, py: number, pz: number): CFrame
		return base * CFrame.new(px, py, pz)
	end
	part(model, "LeftLeg", Vector3.new(1, 2, 1), at(-0.5, 1, 0), PANTS)
	part(model, "RightLeg", Vector3.new(1, 2, 1), at(0.5, 1, 0), PANTS)
	local root = part(model, "HumanoidRootPart", Vector3.new(2, 2, 1), at(0, 3, 0), CLOTH)
	root.Transparency = 1
	part(model, "UpperTorso", Vector3.new(2, 2, 1), at(0, 3, 0), CLOTH)
	part(model, "LeftArm", Vector3.new(1, 2, 1), at(-1.5, 3, 0), SKIN)
	part(model, "RightArm", Vector3.new(1, 2, 1), at(1.5, 3, 0), SKIN)
	local head = part(model, "Head", Vector3.new(1.2, 1.2, 1.2), at(0, 4.6, 0), SKIN)
	model.PrimaryPart = root

	local hum = Instance.new("Humanoid")
	hum.MaxHealth = DummyPlan.HEALTH
	hum.Health = DummyPlan.HEALTH
	hum.WalkSpeed = 0
	hum.JumpHeight = 0
	hum.RequiresNeck = false
	hum.BreakJointsOnDeath = false
	hum.DisplayDistanceType = Enum.HumanoidDisplayDistanceType.None
	hum.Parent = model

	model:SetAttribute("Dummy", true)
	CollectionService:AddTag(model, "Zombie")

	-- floating damage numbers: all hits of one frame (a shotgun volley) add up
	local show = damageLabel(head)
	local last = hum.Health
	local pending = 0
	hum.HealthChanged:Connect(function(health)
		local lost = last - health
		last = health
		if lost > 0.01 then
			pending += lost
			if pending == lost then
				task.defer(function()
					show(pending)
					pending = 0
				end)
			end
		end
	end)
	return model
end

local function spawnDummy(spec)
	local model = build(spec)
	model.Parent = folder
	local hum = model:FindFirstChildOfClass("Humanoid") :: Humanoid
	hum.Died:Connect(function()
		CollectionService:RemoveTag(model, "Zombie")
		-- topple: fade out so a dead one never blocks a view
		for _, p in model:GetChildren() do
			if p:IsA("BasePart") and p.Name ~= "HumanoidRootPart" then
				p.CanCollide = false
				TweenService:Create(p, TweenInfo.new(1.5), { Transparency = 0.8 }):Play()
			end
		end
		task.delay(DummyPlan.RESPAWN, function()
			model:Destroy()
			spawnDummy(spec)
		end)
	end)
end

for _, spec in DummyPlan.list do
	spawnDummy(spec)
end
print(string.format("[ZombieRuins] %d target dummies ready", #DummyPlan.list))
