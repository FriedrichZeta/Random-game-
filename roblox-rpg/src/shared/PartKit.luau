--!strict
-- Turns layout part specs (ArenaLayout, TownLayout) into Instances. Parts sharing a model name become one
-- Model, filled first and parented once; the rest go into a Folder per category.
local PartKit = {}

local function v3(t): Vector3
	return Vector3.new(t.x, t.y, t.z)
end

function PartKit.makePart(p): BasePart
	local part: BasePart
	if p.shape == "Spawn" then
		local s = Instance.new("SpawnLocation")
		s.Neutral = true
		s.Duration = 0
		s.Enabled = true
		part = s
	elseif p.shape == "Wedge" then
		part = Instance.new("WedgePart")
	else
		local b = Instance.new("Part")
		if p.shape == "Cylinder" then
			b.Shape = Enum.PartType.Cylinder
		elseif p.shape == "Ball" then
			b.Shape = Enum.PartType.Ball
		end
		part = b
	end
	part.Anchored = true
	part.Size = v3(p.size)
	part.CFrame = CFrame.new(p.pos.x, p.pos.y, p.pos.z)
		* CFrame.Angles(math.rad(p.rot.x), math.rad(p.rot.y), math.rad(p.rot.z))
	part.Color = Color3.fromRGB(p.color.r, p.color.g, p.color.b)
	part.Material = (Enum.Material :: any)[p.material]
	part.TopSurface = Enum.SurfaceType.Smooth
	part.BottomSurface = Enum.SurfaceType.Smooth
	part.CanCollide = p.collide
	part.CanQuery = p.query
	part.CanTouch = p.shape == "Spawn"
	-- the layouts' shadow rule (low-poly 4.2), with a guard: nothing that glows or is see-through casts one
	part.CastShadow = p.shadow and p.material ~= "Neon" and (p.transparency or 0) <= 0
	if p.transparency then
		part.Transparency = p.transparency
	end
	part.Reflectance = 0
	part.Name = p.name
	if p.gui then
		local gui = Instance.new("SurfaceGui")
		gui.Face = (Enum.NormalId :: any)[p.gui.face]
		gui.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
		gui.PixelsPerStud = 50
		gui.LightInfluence = 1
		local label = Instance.new("TextLabel")
		label.BackgroundTransparency = 1
		label.Size = UDim2.fromScale(1, 1)
		label.Font = Enum.Font.FredokaOne
		label.TextScaled = true
		local c = p.gui.color
		label.TextColor3 = Color3.fromRGB(c[1], c[2], c[3])
		label.Text = table.concat(p.gui.lines, "\n")
		label.Parent = gui
		gui.Parent = part
	end
	return part
end

-- Builds every part of `layout` under a new Folder named `name` (not parented). Returns it and the count.
function PartKit.build(layout, name: string): (Folder, number)
	local root = Instance.new("Folder")
	root.Name = name
	local folders: { [string]: Folder } = {}
	local models: { [string]: { model: Model, folder: Folder } } = {}
	local count = 0
	for _, p in layout.parts do
		local folder = folders[p.cat]
		if not folder then
			folder = Instance.new("Folder")
			folder.Name = p.cat
			folders[p.cat] = folder
		end
		local part = PartKit.makePart(p)
		count += 1
		if p.model then
			local m = models[p.model]
			if not m then
				local mm = Instance.new("Model")
				mm.Name = p.model
				m = { model = mm, folder = folder }
				models[p.model] = m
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
	for mname, m in models do
		local info = layout.models[mname]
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
		folder.Parent = root
	end
	return root, count
end

return PartKit
