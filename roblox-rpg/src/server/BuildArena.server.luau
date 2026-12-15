-- Builds the Training Yard at server start from the pure layout (look notes section 1).
-- Parts sharing a model name become one Model, filled first and parented once.
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local ArenaLayout = require(ReplicatedStorage:WaitForChild("Shared").Logic.ArenaLayout)

local t0 = os.clock()
local layout = ArenaLayout.generate(ArenaLayout.SEED)

local function v3(t)
	return Vector3.new(t.x, t.y, t.z)
end

local function makePart(p)
	local part
	if p.shape == "Spawn" then
		part = Instance.new("SpawnLocation")
		part.Neutral = true
		part.Duration = 0
		part.Enabled = true
	else
		part = Instance.new("Part")
		if p.shape == "Cylinder" then
			part.Shape = Enum.PartType.Cylinder
		elseif p.shape == "Ball" then
			part.Shape = Enum.PartType.Ball
		end
	end
	part.Anchored = true
	part.Size = v3(p.size)
	part.CFrame = CFrame.new(p.pos.x, p.pos.y, p.pos.z)
		* CFrame.Angles(math.rad(p.rot.x), math.rad(p.rot.y), math.rad(p.rot.z))
	part.Color = Color3.fromRGB(p.color.r, p.color.g, p.color.b)
	part.Material = Enum.Material[p.material]
	part.TopSurface = Enum.SurfaceType.Smooth
	part.BottomSurface = Enum.SurfaceType.Smooth
	part.CanCollide = p.collide
	part.CanQuery = p.query
	part.CanTouch = p.shape == "Spawn"
	part.CastShadow = p.shadow
	if p.transparency then
		part.Transparency = p.transparency
	end
	if p.reflectance then
		part.Reflectance = p.reflectance
	end
	part.Name = p.name
	if p.gui then
		local gui = Instance.new("SurfaceGui")
		gui.Face = Enum.NormalId[p.gui.face]
		gui.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
		gui.PixelsPerStud = 50
		gui.LightInfluence = 1
		local label = Instance.new("TextLabel")
		label.BackgroundTransparency = 1
		label.Size = UDim2.fromScale(1, 1)
		label.Font = Enum.Font.GothamBold
		label.TextScaled = true
		label.TextColor3 = Color3.fromRGB(p.gui.color[1], p.gui.color[2], p.gui.color[3])
		label.Text = table.concat(p.gui.lines, "\n")
		label.Parent = gui
		gui.Parent = part
	end
	return part
end

local arena = Instance.new("Folder")
arena.Name = "Arena"
local folders = {}
local models = {}
local count = 0

for _, p in layout.parts do
	local folder = folders[p.cat]
	if not folder then
		folder = Instance.new("Folder")
		folder.Name = p.cat
		folders[p.cat] = folder
	end
	local part = makePart(p)
	count += 1
	if p.model then
		local m = models[p.model]
		if not m then
			m = Instance.new("Model")
			m.Name = p.model
			models[p.model] = { model = m, folder = folder }
			m = models[p.model]
		end
		part.Parent = m.model
		local info = layout.models[p.model]
		if info and info.primary == p.name and not m.model.PrimaryPart then
			m.model.PrimaryPart = part
		end
	else
		part.Parent = folder
	end
end

for name, m in models do
	local info = layout.models[name]
	if info then
		for k, v in info.attrs do
			if type(v) == "table" then
				m.model:SetAttribute(k, v3(v))
			else
				m.model:SetAttribute(k, v)
			end
		end
	end
	m.model.Parent = m.folder
end
for _, folder in folders do
	folder.Parent = arena
end

local sz = layout.features.safeZone
arena:SetAttribute("SafeZone", Rect.new(sz.x1, sz.z1, sz.x2, sz.z2))
arena.Parent = workspace
workspace:SetAttribute("ArenaReady", true)

print(string.format("[TrainingYard] arena built: %d parts in %.2fs", count, os.clock() - t0))
