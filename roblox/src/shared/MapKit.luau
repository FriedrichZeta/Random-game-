-- MapKit: turns a RuinsLayout result into Instances.
--
-- Parts go into workspace.Map/{Ground,Buildings,Rubble,Wrecks,Edge,Props}; parts that
-- share a model name become one Model (building models stream atomically). Each model is
-- filled first and parented once. Markers go into workspace.Markers. Lights and fx are
-- attached to their carrier parts, with attributes the client flicker (Task 3) reads.
--
-- Rotation: CFrame.new(pos) * CFrame.Angles(rad x, rad y, rad z), the convention
-- RuinsLayout uses for every rot.

local MapKit = {}

local FOLDERS = { "Ground", "Buildings", "Rubble", "Wrecks", "Edge", "Props" }

local function rgb(c)
	return Color3.fromRGB(c.r or c[1], c.g or c[2], c.b or c[3])
end

function MapKit.makePart(p)
	local part
	if p.shape == "Wedge" then
		part = Instance.new("WedgePart")
	elseif p.shape == "CornerWedge" then
		part = Instance.new("CornerWedgePart")
	else
		part = Instance.new("Part")
		if p.shape == "Cylinder" then
			part.Shape = Enum.PartType.Cylinder
		end
	end
	part.Anchored = true
	part.Size = Vector3.new(p.size.x, p.size.y, p.size.z)
	part.CFrame = CFrame.new(p.pos.x, p.pos.y, p.pos.z)
		* CFrame.Angles(math.rad(p.rot.x), math.rad(p.rot.y), math.rad(p.rot.z))
	part.Color = rgb(p.color)
	part.Material = Enum.Material[p.material]
	part.TopSurface = Enum.SurfaceType.Smooth
	part.BottomSurface = Enum.SurfaceType.Smooth
	part.CanCollide = p.collide == true
	if p.decor then
		part.CanQuery = false
		part.CanTouch = false
		part.CastShadow = false
	end
	if p.noQuery then
		part.CanQuery = false
		part.CanTouch = false
	end
	if p.transparency then
		part.Transparency = p.transparency
		if p.transparency >= 1 then
			part.CastShadow = false
		end
	end
	if p.reflectance then
		part.Reflectance = p.reflectance
	end
	part.Name = p.name or p.material
	if p.tag then
		part:AddTag(p.tag)
	end
	return part
end

local function seq(points)
	local kps = {}
	for _, kp in points do
		table.insert(kps, NumberSequenceKeypoint.new(kp[1], kp[2]))
	end
	return NumberSequence.new(kps)
end

local FIRE = {
	barrel = { size = 5, heat = 9, color = { 255, 128, 48 }, second = { 255, 64, 16 }, smokeSize = 5, opacity = 0.14, rise = 5, smoke = { 46, 42, 40 } },
	car = { size = 9, heat = 13, color = { 255, 128, 48 }, second = { 255, 64, 16 }, smokeSize = 10, opacity = 0.22, rise = 7, smoke = { 34, 32, 31 } },
	bus = { size = 7, heat = 11, color = { 255, 128, 48 }, second = { 255, 64, 16 }, smokeSize = 9, opacity = 0.20, rise = 6, smoke = { 36, 34, 32 } },
	debris = { size = 6, heat = 8, color = { 255, 120, 44 }, second = { 240, 60, 14 }, smokeSize = 7, opacity = 0.12, rise = 4, smoke = { 48, 44, 42 } },
}

local function addFire(part, preset, name)
	local f = FIRE[preset]
	local fire = Instance.new("Fire")
	fire.Size = f.size
	fire.Heat = f.heat
	fire.Color = rgb(f.color)
	fire.SecondaryColor = rgb(f.second)
	fire.TimeScale = 1
	fire.Parent = part
	local smoke = Instance.new("Smoke")
	smoke.Size = f.smokeSize
	smoke.Opacity = f.opacity
	smoke.RiseVelocity = f.rise
	smoke.Color = rgb(f.smoke)
	smoke.TimeScale = 1
	smoke.Parent = part
	local e = Instance.new("ParticleEmitter")
	e.Name = "Embers"
	e.Texture = "rbxasset://textures/particles/sparkles_main.dds"
	e.Rate = 5
	e.Lifetime = NumberRange.new(1.2, 2.6)
	e.Speed = NumberRange.new(2, 5)
	e.SpreadAngle = Vector2.new(20, 20)
	e.EmissionDirection = Enum.NormalId.Top
	e.Size = seq({ { 0, 0.18 }, { 1, 0 } })
	e.Transparency = seq({ { 0, 0 }, { 0.7, 0.2 }, { 1, 1 } })
	e.Color = ColorSequence.new(Color3.fromRGB(255, 170, 70), Color3.fromRGB(255, 70, 20))
	e.LightEmission = 1
	e.LightInfluence = 0
	e.Acceleration = Vector3.new(0.8, 1.5, 0.4)
	e.Drag = 0.8
	e.Parent = part
	part.Name = name
	part:AddTag("RuinsFire")
end

local function addFog(part, name)
	local e = Instance.new("ParticleEmitter")
	e.Name = "Fog"
	e.Shape = Enum.ParticleEmitterShape.Box
	e.ShapeStyle = Enum.ParticleEmitterShapeStyle.Volume
	e.Texture = "rbxasset://textures/particles/smoke_main.dds"
	e.Rate = 2.5
	e.Lifetime = NumberRange.new(9, 14)
	e.Speed = NumberRange.new(0.2, 0.6)
	e.EmissionDirection = Enum.NormalId.Top
	e.SpreadAngle = Vector2.new(60, 60)
	e.Acceleration = Vector3.new(0, 0.03, 0)
	e.Drag = 0.4
	e.Size = seq({ { 0, 6 }, { 1, 14 } })
	e.Transparency = seq({ { 0, 1 }, { 0.2, 0.8 }, { 0.7, 0.86 }, { 1, 1 } })
	e.Color = ColorSequence.new(Color3.fromRGB(104, 108, 118))
	e.LightInfluence = 1
	e.LightEmission = 0
	e.Rotation = NumberRange.new(0, 360)
	e.RotSpeed = NumberRange.new(-6, 6)
	e.Parent = part
	part.Name = name
	part:AddTag("AlleyFog")
end

local function addLight(part, l)
	local light
	if l.kind == "spot" then
		light = Instance.new("SpotLight")
		light.Angle = l.angle or 75
		light.Face = Enum.NormalId[l.face or "Front"]
	else
		light = Instance.new("PointLight")
	end
	light.Name = l.name
	light.Color = rgb(l.color)
	light.Brightness = l.brightness
	light.Range = l.range
	light.Shadows = l.shadows == true
	light:SetAttribute("FlickerMode", l.mode)
	light:SetAttribute("BaseBrightness", l.brightness)
	light:SetAttribute("BaseRange", l.range)
	light:SetAttribute("BaseColor", rgb(l.color))
	light.Parent = part
	light:AddTag("RuinsLight")
	return light
end

-- Exposed so other props (the mystery chest) light up the same way as the map lights.
MapKit.addLight = addLight

-- Builds the whole layout. Returns { parts, lights, fx, map, markers }.
function MapKit.build(layout, parent)
	parent = parent or workspace
	local old = parent:FindFirstChild("Map")
	if old then
		old:Destroy()
	end
	local oldMarkers = parent:FindFirstChild("Markers")
	if oldMarkers then
		oldMarkers:Destroy()
	end

	local map = Instance.new("Folder")
	map.Name = "Map"
	local folders = {}
	for _, name in FOLDERS do
		local f = Instance.new("Folder")
		f.Name = name
		f.Parent = map
		folders[name] = f
	end

	-- build every part, grouping by (kind, model)
	local instances = {}
	local models = {}
	local order = {}
	for i, p in layout.parts do
		local part = MapKit.makePart(p)
		instances[i] = part
		if p.model then
			local key = p.kind .. "/" .. p.model
			local m = models[key]
			if not m then
				m = Instance.new("Model")
				m.Name = p.model
				if p.kind == "Buildings" or p.kind == "Wrecks" then
					m.ModelStreamingMode = Enum.ModelStreamingMode.Atomic
				end
				models[key] = m
				table.insert(order, { m, folders[p.kind] })
			end
			part.Parent = m
		else
			part.Parent = folders[p.kind]
		end
	end

	-- lights and fx go on their carrier parts before anything is parented to workspace
	for _, l in layout.lights do
		addLight(instances[l.part], l)
	end
	for _, f in layout.fx do
		local part = instances[f.part]
		if f.fire then
			addFire(part, f.preset, f.name)
		elseif f.fog then
			addFog(part, f.name)
		end
	end
	for _, pair in order do
		pair[1].Parent = pair[2]
	end
	map.Parent = parent

	-- markers
	local markers = Instance.new("Folder")
	markers.Name = "Markers"
	local function marker(name, pos, size)
		local m = Instance.new("Part")
		m.Name = name
		m.Anchored = true
		m.CanCollide = false
		m.CanQuery = false
		m.CanTouch = false
		m.CastShadow = false
		m.Transparency = 1
		m.Size = size
		m.Position = Vector3.new(pos.x, pos.y, pos.z)
		m.Parent = markers
		return m
	end
	for _, z in layout.markers.zombie do
		local m = marker("ZombieSpawn", z, Vector3.new(4, 6, 4))
		m:SetAttribute("Alley", z.name)
	end
	marker("PlayerBase", layout.markers.base, Vector3.new(4, 6, 4))
	local s = layout.markers.spawn
	local spawn = Instance.new("SpawnLocation")
	spawn.Name = "SpawnLocation"
	spawn.Anchored = true
	spawn.Size = Vector3.new(6, 1, 6)
	spawn.Position = Vector3.new(s.x, s.y, s.z)
	spawn.Color = Color3.fromRGB(96, 92, 88)
	spawn.Material = Enum.Material.Concrete
	spawn.TopSurface = Enum.SurfaceType.Smooth
	spawn.BottomSurface = Enum.SurfaceType.Smooth
	spawn.Neutral = true
	spawn.Duration = 0
	for _, d in spawn:GetChildren() do
		if d:IsA("Decal") then
			d:Destroy()
		end
	end
	spawn.Parent = markers
	markers.Parent = parent

	return {
		parts = #layout.parts,
		lights = #layout.lights,
		fx = #layout.fx,
		map = map,
		markers = markers,
	}
end

return MapKit
