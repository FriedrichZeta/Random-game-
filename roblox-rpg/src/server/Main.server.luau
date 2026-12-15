--!strict
-- Starts the combat services once the arena is built (BuildArena.server.luau).
local Net = require(script.Parent.Net)
local Progress = require(script.Parent.Progress)
local Fighters = require(script.Parent.Fighters)
local Enemies = require(script.Parent.Enemies)

local _ = Net
if not workspace:GetAttribute("ArenaReady") then
	workspace:GetAttributeChangedSignal("ArenaReady"):Wait()
end

local fx = Instance.new("Folder")
fx.Name = "FX"
fx.Parent = workspace

Progress.init()
Fighters.init(Enemies)
Enemies.init(Fighters)
print("[TrainingYard] combat services running")
