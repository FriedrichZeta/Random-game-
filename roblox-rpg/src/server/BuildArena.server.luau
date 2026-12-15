-- Builds the Training Yard (look notes section 1) and the town of Emberford (town hub note) at server
-- start from the pure layouts, then sets workspace.ArenaReady.
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local ArenaLayout = require(Shared.Logic.ArenaLayout)
local TownLayout = require(Shared.Logic.TownLayout)
local PartKit = require(Shared.PartKit)

local t0 = os.clock()
local layout = ArenaLayout.generate(ArenaLayout.SEED)
local arena, count = PartKit.build(layout, "Arena")
local sz = layout.features.safeZone
arena:SetAttribute("SafeZone", Rect.new(sz.x1, sz.z1, sz.x2, sz.z2))
arena.Parent = workspace

local town = TownLayout.generate(TownLayout.SEED)
local terrain = workspace.Terrain
for _, f in town.terrain do
	terrain:FillBlock(CFrame.new(f.cx, f.cy, f.cz), Vector3.new(f.sx, f.sy, f.sz), (Enum.Material :: any)[f.material])
end
local townFolder, townCount = PartKit.build(town, "Town")
local r = TownLayout.RECT
townFolder:SetAttribute("Rect", Rect.new(r.x1, r.z1, r.x2, r.z2))
townFolder.Parent = workspace

workspace:SetAttribute("ArenaReady", true)
print(string.format("[TrainingYard] arena %d parts, town %d parts in %.2fs", count, townCount, os.clock() - t0))
