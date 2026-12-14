--!strict
-- Owns the clock: advances Lighting.ClockTime over a 16-minute cycle (8 min with the
-- lights off, 8 with them on) and sets ReplicatedStorage's "Night" attribute when the
-- lights switch. Each client blends the look and switches the lights itself
-- (DayNight.client.luau), so the server sends no per-part changes.

local Lighting = game:GetService("Lighting")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Balance = require(Shared:WaitForChild("Balance"))
local DayCycle = require(Shared:WaitForChild("Logic"):WaitForChild("DayCycle"))
local LookLighting = require(Shared:WaitForChild("LookLighting"))
local LightingApply = require(Shared:WaitForChild("LightingApply"))

local cfg = Balance.dayNight
local clock = cfg.startClock
local night = DayCycle.isNight(clock, cfg)

Lighting.ClockTime = clock
ReplicatedStorage:SetAttribute("Night", night)
-- The server's own copy of the look, so the place is right before a client blends it.
LightingApply.apply(DayCycle.blend(LookLighting, clock), nil)

local pending = 0
RunService.Heartbeat:Connect(function(dt: number)
	pending += dt
	if pending < 0.1 then
		return
	end
	clock = DayCycle.advance(clock, pending, cfg)
	pending = 0
	Lighting.ClockTime = clock
	local now = DayCycle.isNight(clock, cfg)
	if now ~= night then
		night = now
		ReplicatedStorage:SetAttribute("Night", night)
	end
end)
