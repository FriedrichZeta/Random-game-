-- Builds the Zombie Ruins arena at server start from the seeded layout.
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local RuinsLayout = require(Shared.Logic.RuinsLayout)
local MapKit = require(Shared.MapKit)

local SEED = 7

local t0 = os.clock()
local layout = RuinsLayout.generate(SEED, RuinsLayout.defaultConfig())
local result = MapKit.build(layout, workspace)

-- Low cloud deck (look notes: optional; first thing to drop if the phone struggles).
local terrain = workspace:FindFirstChildOfClass("Terrain")
if terrain and not terrain:FindFirstChildOfClass("Clouds") then
	local clouds = Instance.new("Clouds")
	clouds.Cover = 0.72
	clouds.Density = 0.6
	clouds.Color = Color3.fromRGB(128, 110, 104)
	clouds.Parent = terrain
end

workspace:SetAttribute("MapReady", true)
print(
	string.format(
		"[ZombieRuins] map built (seed %d): %d parts, %d lights, %d fx in %.2fs",
		SEED,
		result.parts,
		result.lights,
		result.fx,
		os.clock() - t0
	)
)
