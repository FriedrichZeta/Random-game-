-- Builds the 8 gun Tools from the part tables in GunModelData (primitives only: no
-- meshes, no images). Part by part: Handle first, every other part welded to it with one
-- WeldConstraint, all flags off (see the notes, section 1.0).
--
-- The Tool is named after the gun (Guns.luau name) and carries the attribute GunId. The
-- loadout (src/server/LoadoutApi.luau) adds the Mag and Reserve attributes.

local GunModelData = require(script.Parent.GunModelData)
local Guns = require(script.Parent.Guns)

local GunModels = {}

local SHAPES = {
	Block = "Part",
	Cylinder = "Part",
	Ball = "Part",
	Wedge = "WedgePart",
}

local function resolveColor(c)
	local spec = c
	if type(c) == "string" then
		spec = GunModelData.PALETTE[c]
		assert(spec, "unknown palette key " .. c)
	end
	return Color3.fromRGB(spec[1], spec[2], spec[3]), Enum.Material[spec[4]], spec[5]
end

local function makePart(row)
	local part = Instance.new(SHAPES[row.shape])
	if row.shape == "Cylinder" then
		part.Shape = Enum.PartType.Cylinder
	elseif row.shape == "Ball" then
		part.Shape = Enum.PartType.Ball
	end
	part.Name = row.name
	part.Size = Vector3.new(row.size[1], row.size[2], row.size[3])
	local pose = row.pose or { 0, 0, 0 }
	part.CFrame = CFrame.new(row.off[1], row.off[2], row.off[3])
		* CFrame.Angles(math.rad(pose[1]), math.rad(pose[2]), math.rad(pose[3]))
	local color, material, reflectance = resolveColor(row.color)
	part.Color = color
	part.Material = material
	if reflectance then
		part.Reflectance = reflectance
	end
	if row.transparency then
		part.Transparency = row.transparency
	end
	part.Anchored = false
	part.CanCollide = false
	part.CanTouch = false
	part.CanQuery = false
	part.CastShadow = false
	part.Massless = true
	part.TopSurface = Enum.SurfaceType.Smooth
	part.BottomSurface = Enum.SurfaceType.Smooth
	return part
end

-- Builds the Tool for a gun id ("pistol", "ar", ...). Not parented.
function GunModels.build(id: string): Tool
	local data = GunModelData[id]
	local gun = Guns[id]
	assert(data and gun, "unknown gun " .. tostring(id))

	local tool = Instance.new("Tool")
	tool.Name = gun.name
	tool.ToolTip = gun.name
	tool.RequiresHandle = true
	tool.CanBeDropped = false
	tool.Grip = CFrame.new(data.grip[1], data.grip[2], data.grip[3])
	tool:SetAttribute("GunId", id)

	local byName = {}
	local handle
	for _, row in data.parts do
		local part = makePart(row)
		byName[row.name] = part
		if row.name == "Handle" then
			handle = part
		end
	end
	assert(handle, id .. " has no Handle")

	for _, part in byName do
		if part ~= handle then
			local weld = Instance.new("WeldConstraint")
			weld.Part0 = handle
			weld.Part1 = part
			weld.Parent = part
		end
		part.Parent = tool
	end

	for _, a in data.attachments do
		local attachment = Instance.new("Attachment")
		attachment.Name = a.name
		attachment.Position = Vector3.new(a.pos[1], a.pos[2], a.pos[3])
		attachment.Parent = byName[a.part]
	end

	return tool
end

return GunModels
