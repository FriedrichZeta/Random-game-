-- Builds the land and Thornwood (world note), the Training Yard (look notes section 1) and the town of
-- Emberford (town hub note) at server start from the pure layouts, then sets workspace.ArenaReady.
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local ArenaLayout = require(Shared.Logic.ArenaLayout)
local TownLayout = require(Shared.Logic.TownLayout)
local WorldLayout = require(Shared.Logic.WorldLayout)
local Palette = require(Shared.Logic.Palette)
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

local function rgb(c: { number }): Color3
	return Color3.fromRGB(c[1], c[2], c[3])
end

local world = WorldLayout.generate(WorldLayout.SEED)
local columns = writeLand()
-- the land in palette colours (low-poly 1.4): Terrain keeps its faint built-in texture, recoloured; the rocks
-- are parts now (no FillBall boulders)
local P = Palette.C
for name, c in {
	Grass = P.GRASS_LOW, LeafyGrass = P.GRASS_MID, Ground = P.GRASS_HIGH, Mud = P.PATH, Sand = P.SAND,
	Rock = P.STONE, Snow = P.SNOW, Pavement = P.STONE_LIGHT, Cobblestone = P.STONE_LIGHT, Slate = P.STONE_DARK,
} do
	terrain:SetMaterialColor((Enum.Material :: any)[name], rgb(c))
end
-- a flat, bright, slightly milky lake (1.5)
terrain.WaterColor = rgb(P.WATER)
terrain.WaterTransparency = 0.3
terrain.WaterReflectance = 0.05
terrain.WaterWaveSize = 0.05
terrain.WaterWaveSpeed = 6
-- no grass blades: not low-poly, and costly on phones
pcall(function()
	(terrain :: any).Decoration = false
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

-- soft stylised clouds that need no texture (1.3); Roblox turns them off at low quality
local clouds = terrain:FindFirstChildOfClass("Clouds") or Instance.new("Clouds")
clouds.Cover = 0.5
clouds.Density = 0.45
clouds.Color = rgb(Palette.LIGHT.CLOUD)
clouds.Parent = terrain

workspace:SetAttribute("ArenaReady", true)
print(string.format(
	"[TrainingYard] land %d columns, world %d parts, arena %d parts, town %d parts in %.2fs",
	columns, worldCount, count, townCount, os.clock() - t0
))
