--!strict
-- Police car light bars (look notes 6.1 "Flashing"): while a police car chases
-- (its "Flashing" attribute, set by the server), red lit 0.25 s, then blue lit
-- 0.25 s, repeat; the bar's PointLight takes the lit half's colour. Drawn here on
-- each client, only for police cars within 300 studs of the camera; the rest stay
-- unlit.

local RunService = game:GetService("RunService")

local RANGE = 300
local HALF_S = 0.25

local function setPart(p: BasePart?, lit: boolean)
	if not p then
		return
	end
	local c = p:GetAttribute(if lit then "OnColor" else "OffColor")
	if typeof(c) == "Color3" then
		p.Color = c
	end
	p.Material = if lit then Enum.Material.Neon else Enum.Material.SmoothPlastic
end

-- last shown state per car: 0 off, 1 red, 2 blue
local shown: { [Model]: number } = {}

RunService.Heartbeat:Connect(function()
	local folder = workspace:FindFirstChild("PoliceCars")
	local camera = workspace.CurrentCamera
	if not folder or not camera then
		return
	end
	local phase = if math.floor(os.clock() / HALF_S) % 2 == 0 then 1 else 2
	local camPos = camera.CFrame.Position
	for _, car in folder:GetChildren() do
		if not car:IsA("Model") then
			continue
		end
		local red = car:FindFirstChild("BarRed") :: BasePart?
		local blue = car:FindFirstChild("BarBlue") :: BasePart?
		local barBase = car:FindFirstChild("BarBase") :: BasePart?
		if not red or not blue or not barBase then
			continue -- not streamed in yet
		end
		local want = 0
		if car:GetAttribute("Flashing") == true and (barBase.Position - camPos).Magnitude <= RANGE then
			want = phase
		end
		if shown[car] ~= want then
			shown[car] = want
			setPart(red, want == 1)
			setPart(blue, want == 2)
			local light = barBase:FindFirstChild("BarLight") :: PointLight?
			if light then
				light.Enabled = want ~= 0
				local lit = if want == 1 then red else blue
				local c = lit:GetAttribute("OnColor")
				if typeof(c) == "Color3" then
					light.Color = c
				end
			end
		end
	end
	for car in shown do
		if car.Parent ~= folder then
			shown[car] = nil
		end
	end
end)
