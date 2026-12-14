--!strict
-- Coin pile effects on the client (look notes 5.3): the glow light pulses
-- (Brightness 1.2 + 0.5 sin(3t)), and in a pile's last 6 s its coins blink between
-- Transparency 0 and 0.6 at 4 Hz. The server owns the piles (Piles.server).
-- Piles stream in whole (Atomic), so a pile's parts are cached when it arrives.

local RunService = game:GetService("RunService")

local BLINK_S = 6

type Entry = { model: Instance, coins: { BasePart }, lights: { PointLight }, off: boolean? }

local folder = workspace:WaitForChild("Piles")
local entries: { [Instance]: Entry } = {}

local function add(model: Instance)
	local e: Entry = { model = model, coins = {}, lights = {}, off = nil }
	for _, d in model:GetDescendants() do
		if d:IsA("PointLight") then
			table.insert(e.lights, d)
		elseif d:IsA("BasePart") and d:GetAttribute("Coin") then
			table.insert(e.coins, d)
		end
	end
	entries[model] = e
end

folder.ChildAdded:Connect(add)
folder.ChildRemoved:Connect(function(model)
	entries[model] = nil
end)
for _, model in folder:GetChildren() do
	add(model)
end

RunService.Heartbeat:Connect(function()
	local now = workspace:GetServerTimeNow()
	local brightness = 1.2 + 0.5 * math.sin(os.clock() * 3)
	for model, e in entries do
		local born = model:GetAttribute("BornAt")
		local life = model:GetAttribute("Life")
		if type(born) ~= "number" or type(life) ~= "number" then
			continue
		end
		for _, light in e.lights do
			light.Brightness = brightness
		end
		local left = born + life - now
		local off = left < BLINK_S and math.floor(left * 8) % 2 == 1
		if off ~= e.off then
			e.off = off
			for _, coin in e.coins do
				coin.Transparency = if off then 0.6 else 0
			end
		end
	end
end)
