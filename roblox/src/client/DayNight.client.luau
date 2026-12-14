--!strict
-- Client side of the day-night cycle (look notes 4.3):
-- * every 0.2 s, blends the Lighting look from ClockTime (local, no replication);
-- * switches the tagged city lights when ReplicatedStorage's "Night" attribute
--   changes, 60 per frame in a seeded shuffled order (the city lights up over ~2 s);
-- * sets a tagged part that streams in to the current state at once;
-- * blinks the office aviation lights (1 s on, 1 s off).

local CollectionService = game:GetService("CollectionService")
local Lighting = game:GetService("Lighting")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local DayCycle = require(Shared:WaitForChild("Logic"):WaitForChild("DayCycle"))
local LookLighting = require(Shared:WaitForChild("LookLighting"))
local LightingApply = require(Shared:WaitForChild("LightingApply"))

local function isNight(): boolean
	return ReplicatedStorage:GetAttribute("Night") == true
end

local function setPart(p: Instance, night: boolean)
	if not p:IsA("BasePart") then
		return
	end
	local lit = night and p:GetAttribute("LitAtNight") == true
	local mat = p:GetAttribute(if lit then "NightMaterial" else "DayMaterial")
	local col = p:GetAttribute(if lit then "NightColor" else "DayColor")
	if type(mat) == "string" then
		local ok, m = pcall(function()
			return (Enum.Material :: any)[mat]
		end)
		if ok and m then
			p.Material = m
		end
	end
	if typeof(col) == "Color3" then
		p.Color = col
	end
end

local function setLight(l: Instance, night: boolean)
	if l:IsA("Light") then
		l.Enabled = night
	end
end

local function setGui(p: Instance, night: boolean)
	for _, child in p:GetChildren() do
		if child:IsA("SurfaceGui") then
			child.LightInfluence = if night then 0 else 1
		end
	end
end

local setters = { Lit = setPart, LitLight = setLight, LitGui = setGui }

-- Apply every tagged instance, 60 per frame, in a seeded shuffled order. A newer
-- switch cancels an older one still running.
local generation = 0
local function switchAll(night: boolean)
	generation += 1
	local mine = generation
	local list = {}
	for tag, fn in setters do
		for _, inst in CollectionService:GetTagged(tag) do
			table.insert(list, { inst, fn })
		end
	end
	-- sort by full name first so the seeded shuffle gives the same order every time
	table.sort(list, function(a, b)
		return a[1]:GetFullName() < b[1]:GetFullName()
	end)
	local rng = Random.new(7)
	for i = #list, 2, -1 do
		local j = rng:NextInteger(1, i)
		list[i], list[j] = list[j], list[i]
	end
	for i, entry in list do
		if generation ~= mine then
			return
		end
		if entry[1].Parent then
			entry[2](entry[1], night)
		end
		if i % 60 == 0 then
			RunService.Heartbeat:Wait()
		end
	end
end

for tag, fn in setters do
	CollectionService:GetInstanceAddedSignal(tag):Connect(function(inst)
		fn(inst, isNight())
	end)
	for _, inst in CollectionService:GetTagged(tag) do
		fn(inst, isNight())
	end
end

ReplicatedStorage:GetAttributeChangedSignal("Night"):Connect(function()
	task.spawn(switchAll, isNight())
end)

-- Lighting blend every 0.2 s, plus the aviation blink.
local function asphalt(): BasePart?
	local city = workspace:FindFirstChild("City")
	local roads = city and city:FindFirstChild("Roads")
	local ground = roads and roads:FindFirstChild("Ground")
	if ground and ground:IsA("BasePart") then
		return ground
	end
	return nil
end

task.spawn(function()
	while true do
		LightingApply.apply(DayCycle.blend(LookLighting, Lighting.ClockTime), asphalt())
		local on = math.floor(os.clock()) % 2 == 0
		for _, p in CollectionService:GetTagged("Blink") do
			if p:IsA("BasePart") then
				p.Material = if on then Enum.Material.Neon else Enum.Material.SmoothPlastic
			end
		end
		task.wait(0.2)
	end
end)
