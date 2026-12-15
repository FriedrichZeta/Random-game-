-- Builds the land and Thornwood (world note), the Training Yard (look notes section 1) and the town of
-- Emberford (town hub note) at server start from the pure layouts, then sets workspace.ArenaReady.
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local ArenaLayout = require(Shared.Logic.ArenaLayout)
local TownLayout = require(Shared.Logic.TownLayout)
local WorldLayout = require(Shared.Logic.WorldLayout)
local PartKit = require(Shared.PartKit)

local t0 = os.clock()
local terrain = workspace.Terrain

---------------------------------------------------------------------------- the land (Terrain)

-- Writes the heightmap as voxels, 32 x 32 columns at a time: the surface material in the top 4 studs,
-- earth below, rock deep down, and water in the lake.
local function writeLand(): number
	local W = WorldLayout
	local B, R = W.BOUNDS, W.VOXEL
	local CH = 32
	local MAT = Enum.Material :: any
	local air, water, rock, ground = MAT.Air, MAT.Water, MAT.Rock, MAT.Ground
	local columns = 0
	for cx = B.x1, B.x2 - 1, CH * R do
		for cz = B.z1, B.z2 - 1, CH * R do
			local nx = math.min(CH, (B.x2 - cx) // R)
			local nz = math.min(CH, (B.z2 - cz) // R)
			-- heights with a one-column border, for the slope
			local h = {}
			local top = W.WATER_Y
			for i = 0, nx + 1 do
				h[i] = {}
				for k = 0, nz + 1 do
					local y = W.height(cx + (i - 0.5) * R, cz + (k - 0.5) * R)
					h[i][k] = y
					if i >= 1 and i <= nx and k >= 1 and k <= nz and y > top then
						top = y
					end
				end
			end
			local ny = math.ceil((top - W.FLOOR_Y) / R) + 1
			local mats, occ = table.create(nx), table.create(nx)
			for i = 1, nx do
				local mi, oi = table.create(ny), table.create(ny)
				for j = 1, ny do
					mi[j], oi[j] = table.create(nz, air), table.create(nz, 0)
				end
				for k = 1, nz do
					local x, z = cx + (i - 0.5) * R, cz + (k - 0.5) * R
					local y = h[i][k]
					local gx, gz = (h[i + 1][k] - h[i - 1][k]) / (2 * R), (h[i][k + 1] - h[i][k - 1]) / (2 * R)
					local surf = MAT[W.surface(x, z, y, math.sqrt(gx * gx + gz * gz))]
					local lake = W.inLake(x, z)
					for j = 1, ny do
						local y0 = W.FLOOR_Y + (j - 1) * R
						if y0 + R <= y then
							mi[j][k] = if y - (y0 + R) < R then surf elseif y - y0 < 16 then ground else rock
							oi[j][k] = 1
						elseif y0 < y then
							mi[j][k] = surf
							oi[j][k] = math.max((y - y0) / R, 0.05)
						elseif lake and y0 < W.WATER_Y then
							mi[j][k] = water
							oi[j][k] = math.min((W.WATER_Y - y0) / R, 1)
						end
					end
					columns += 1
				end
				mats[i], occ[i] = mi, oi
			end
			local lo = Vector3.new(cx, W.FLOOR_Y, cz)
			local region = Region3.new(lo, lo + Vector3.new(nx * R, ny * R, nz * R))
			terrain:WriteVoxels(region, R, mats, occ)
		end
	end
	return columns
end

local world = WorldLayout.generate(WorldLayout.SEED)
local columns = writeLand()
for _, r in world.rocks do
	terrain:FillBall(Vector3.new(r.x, r.y, r.z), r.r, (Enum.Material :: any)[r.material])
end
-- softer, warmer ground colours, a clear lake and grass blades where the engine allows them
for name, c in {
	Grass = Color3.fromRGB(108, 132, 66), LeafyGrass = Color3.fromRGB(86, 116, 56), Mud = Color3.fromRGB(104, 84, 62),
	Ground = Color3.fromRGB(118, 100, 76), Rock = Color3.fromRGB(116, 112, 106), Sand = Color3.fromRGB(196, 180, 140),
} do
	terrain:SetMaterialColor((Enum.Material :: any)[name], c)
end
terrain.WaterColor = Color3.fromRGB(52, 98, 104)
terrain.WaterTransparency = 0.6
terrain.WaterWaveSize = 0.08
pcall(function()
	(terrain :: any).Decoration = true
end)
local worldFolder, worldCount = PartKit.build(world, "World")
worldFolder.Parent = workspace

local layout = ArenaLayout.generate(ArenaLayout.SEED)
local arena, count = PartKit.build(layout, "Arena")
local sz = layout.features.safeZone
arena:SetAttribute("SafeZone", Rect.new(sz.x1, sz.z1, sz.x2, sz.z2))
arena.Parent = workspace

local town = TownLayout.generate(TownLayout.SEED)
for _, f in town.terrain do
	terrain:FillBlock(CFrame.new(f.cx, f.cy, f.cz), Vector3.new(f.sx, f.sy, f.sz), (Enum.Material :: any)[f.material])
end
local townFolder, townCount = PartKit.build(town, "Town")
local r = TownLayout.RECT
townFolder:SetAttribute("Rect", Rect.new(r.x1, r.z1, r.x2, r.z2))
townFolder.Parent = workspace

workspace:SetAttribute("ArenaReady", true)
print(string.format(
	"[TrainingYard] land %d columns, world %d parts, arena %d parts, town %d parts in %.2fs",
	columns, worldCount, count, townCount, os.clock() - t0
))
