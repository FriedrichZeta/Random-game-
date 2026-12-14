--!strict
-- Builds the Metro city from CityLayout's part specs (look notes sections 1 to 3):
-- workspace.City with Roads, Buildings (one Model per block) and Lights, the spawn
-- pads, and workspace.CityData (a Configuration other systems read).
--
-- Parts that change at night are tagged for DayNight.client.luau (look notes 4.3):
--   "Lit"      parts with DayColor, DayMaterial, NightColor, NightMaterial, LitAtNight
--   "LitLight" street lamp SpotLights (on only at night)
--   "LitGui"   parts carrying sign SurfaceGuis (LightInfluence 1 by day, 0 at night)
--   "Blink"    office aviation lights (1 s on, 1 s off)
-- The server only owns the ReplicatedStorage "Night" attribute (DayNight.server.luau).

local CollectionService = game:GetService("CollectionService")
local HttpService = game:GetService("HttpService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Balance = require(Shared:WaitForChild("Balance"))
local CityLayout = require(Shared:WaitForChild("Logic"):WaitForChild("CityLayout"))

local SEED = 2026

-- Look notes section 0: if a newer material is missing, use the same colour on these.
local FALLBACK = { Asphalt = "Concrete", Plaster = "SmoothPlastic", Limestone = "Concrete" }

local materialCache: { [string]: Enum.Material } = {}
local function material(name: string): Enum.Material
	local cached = materialCache[name]
	if cached then
		return cached
	end
	local ok, m = pcall(function()
		return (Enum.Material :: any)[name]
	end)
	if not ok or m == nil then
		m = (Enum.Material :: any)[FALLBACK[name] or "SmoothPlastic"]
	end
	materialCache[name] = m
	return m
end

local function color(c): Color3
	return Color3.fromRGB(c.r, c.g, c.b)
end

local city = CityLayout.generate(SEED, Balance.city)

local root = Instance.new("Folder")
root.Name = "City"
local folders: { [string]: Folder } = {}
for _, name in { "Roads", "Buildings", "Lights" } do
	local f = Instance.new("Folder")
	f.Name = name
	f.Parent = root
	folders[name] = f
end
local models: { [string]: Model } = {}

local function parentFor(spec): Instance
	local folder = folders[spec.folder]
	if spec.group == nil then
		return folder
	end
	local m = models[spec.group]
	if m == nil then
		m = Instance.new("Model")
		m.Name = spec.group
		m.Parent = folder
		models[spec.group] = m
	end
	return m
end

local partCount = 0

local function makeGui(part: BasePart, gui)
	for _, face in gui.faces do
		local sg = Instance.new("SurfaceGui")
		sg.Face = (Enum.NormalId :: any)[face]
		sg.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
		sg.PixelsPerStud = 20
		sg.LightInfluence = 1
		local label = Instance.new("TextLabel")
		label.Size = UDim2.fromScale(1, 1)
		label.BackgroundTransparency = 1
		label.Text = gui.text
		label.TextColor3 = color(gui.textColor)
		label.Font = Enum.Font.GothamBlack
		label.TextScaled = true
		label.Parent = sg
		sg.Parent = part
	end
	CollectionService:AddTag(part, "LitGui")
end

for _, spec in city.parts do
	local p = Instance.new("Part")
	p.Name = spec.kind
	p.Anchored = true
	if spec.shape == "Cylinder" then
		p.Shape = Enum.PartType.Cylinder
	elseif spec.shape == "Ball" then
		p.Shape = Enum.PartType.Ball
	end
	p.Size = Vector3.new(spec.size.x, spec.size.y, spec.size.z)
	local cf = CFrame.new(spec.pos.x, spec.pos.y, spec.pos.z)
	if spec.rot then
		cf *= CFrame.Angles(math.rad(spec.rot.x), math.rad(spec.rot.y), math.rad(spec.rot.z))
	end
	p.CFrame = cf
	p.Color = color(spec.color)
	p.Material = material(spec.material)
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	if spec.collide then
		p.CanCollide = true
	else
		-- decoration (look notes section 0)
		p.CanCollide = false
		p.CanTouch = false
		p.CanQuery = false
		p.CastShadow = false
	end
	if spec.transparency then
		p.Transparency = spec.transparency
	end
	if spec.reflectance then
		p.Reflectance = spec.reflectance
	end
	if spec.night then
		p:SetAttribute("DayColor", p.Color)
		p:SetAttribute("DayMaterial", p.Material.Name)
		p:SetAttribute("NightColor", color(spec.night.color))
		p:SetAttribute("NightMaterial", material(spec.night.material).Name)
		p:SetAttribute("LitAtNight", true)
		CollectionService:AddTag(p, "Lit")
	end
	if spec.light then
		local light = Instance.new("SpotLight")
		light.Face = Enum.NormalId.Bottom
		light.Angle = 110
		light.Range = 30
		light.Brightness = 3
		light.Color = Color3.fromRGB(255, 200, 136)
		light.Shadows = false
		light.Enabled = false
		light.Parent = p
		CollectionService:AddTag(light, "LitLight")
	end
	if spec.gui then
		makeGui(p, spec.gui)
	end
	if spec.kind == "aviationLight" then
		CollectionService:AddTag(p, "Blink")
	end
	if spec.kind == "ground" then
		p.Name = "Ground"
	end
	p.Parent = parentFor(spec)
	partCount += 1
end

-- Spawn pads on the sidewalk corners at the centre crossing.
for i, s in city.spawns do
	local pad = Instance.new("SpawnLocation")
	pad.Name = "Spawn" .. i
	pad.Anchored = true
	pad.Size = Vector3.new(6, 0.2, 6)
	pad.Position = Vector3.new(s.x, s.y + 0.1, s.z)
	pad.Color = Color3.fromRGB(120, 118, 112)
	pad.Material = Enum.Material.Concrete
	pad.TopSurface = Enum.SurfaceType.Smooth
	pad.Neutral = true
	pad.Duration = 0
	pad.Parent = root
	partCount += 1
end

root.Parent = workspace

-- CityData: positions other systems need.
local function v3(v): Vector3
	return Vector3.new(v.x, v.y, v.z)
end
local function plain(list)
	local out = {}
	for _, v in list do
		table.insert(out, {
			x = math.round(v.x * 100) / 100,
			y = math.round(v.y * 100) / 100,
			z = math.round(v.z * 100) / 100,
		})
	end
	return out
end
local data = Instance.new("Configuration")
data.Name = "CityData"
data:SetAttribute("depot", v3(city.depot))
data:SetAttribute("policeStation", v3(city.policeStation))
data:SetAttribute("centre", v3(city.centre))
data:SetAttribute("drops", HttpService:JSONEncode(plain(city.drops)))
data:SetAttribute("carPoints", HttpService:JSONEncode(plain(city.carPoints)))
data:SetAttribute("spawns", HttpService:JSONEncode(plain(city.spawns)))
local paths = {}
for _, path in city.sidewalkPaths do
	table.insert(paths, plain(path))
end
data:SetAttribute("paths", HttpService:JSONEncode(paths))
for name, group in { Depot = "Block_0_1", PoliceStation = "Block_5_4" } do
	local ref = Instance.new("ObjectValue")
	ref.Name = name
	ref.Value = models[group]
	ref.Parent = data
end
data.Parent = workspace

print(string.format("City parts: %d", partCount))
