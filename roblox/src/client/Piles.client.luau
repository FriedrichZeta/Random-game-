--!strict
-- Coin pile effects on the client (look notes 5.3): the glow light pulses
-- (Brightness 1.2 + 0.5 sin(3t)), and in a pile's last 6 s its coins blink between
-- Transparency 0 and 0.6 at 4 Hz. The server owns the piles (Piles.server).

local RunService = game:GetService("RunService")

local BLINK_S = 6

local folder = workspace:WaitForChild("Piles")

RunService.Heartbeat:Connect(function()
	local now = workspace:GetServerTimeNow()
	local brightness = 1.2 + 0.5 * math.sin(os.clock() * 3)
	for _, pile in folder:GetChildren() do
		local born = pile:GetAttribute("BornAt")
		local life = pile:GetAttribute("Life")
		if type(born) ~= "number" or type(life) ~= "number" then
			continue
		end
		local left = born + life - now
		local blinkOff = left < BLINK_S and math.floor(left * 8) % 2 == 1
		for _, d in pile:GetDescendants() do
			if d:IsA("PointLight") then
				d.Brightness = brightness
			elseif d:IsA("BasePart") and d:GetAttribute("Coin") then
				d.Transparency = if blinkOff then 0.6 else 0
			end
		end
	end
end)
