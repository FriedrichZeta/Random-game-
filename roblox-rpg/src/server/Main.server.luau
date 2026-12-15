--!strict
-- Starts the combat, town and save services once the arena and town are built (BuildArena.server.luau).
local Net = require(script.Parent.Net)
local Progress = require(script.Parent.Progress)
local Fighters = require(script.Parent.Fighters)
local Enemies = require(script.Parent.Enemies)
local Town = require(script.Parent.Town)
local SaveService = require(script.Parent.SaveService)
local LootService = require(script.Parent.LootService)

local _ = Net
if not workspace:GetAttribute("ArenaReady") then
	workspace:GetAttributeChangedSignal("ArenaReady"):Wait()
end

local fx = Instance.new("Folder")
fx.Name = "FX"
fx.Parent = workspace

Progress.init()
Town.init()
Fighters.init(Enemies)
Enemies.init(Fighters)
LootService.init()
SaveService.init() -- last: a loaded save puts its weapon in the player's hand
print("[TrainingYard] combat services running")
