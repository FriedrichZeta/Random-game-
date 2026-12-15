-- Temporary sound diagnostic: preloads every id in SoundIds, shows the result in a small
-- label at the top for 45 s (tap to dismiss), and plays one test shot when loading works.

local ContentProvider = game:GetService("ContentProvider")
local GuiService = game:GetService("GuiService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local SoundService = game:GetService("SoundService")

local shared = ReplicatedStorage:WaitForChild("Shared")
local SoundIds = require(shared:WaitForChild("SoundIds"))
local SoundDiagFormat = require(shared:WaitForChild("Logic"):WaitForChild("SoundDiagFormat"))
local GunSound = require(script.Parent:WaitForChild("GunSound"))

local player = Players.LocalPlayer

local gui = Instance.new("ScreenGui")
gui.Name = "SoundDiag"
gui.ResetOnSpawn = false
gui.IgnoreGuiInset = true -- like the other Gun HUD scripts
gui.DisplayOrder = 20
gui.Parent = player:WaitForChild("PlayerGui")

local box = Instance.new("TextButton")
box.Name = "Label"
box.AnchorPoint = Vector2.new(0.5, 0)
box.Position = UDim2.new(0.5, 0, 0, GuiService:GetGuiInset().Y + 4)
box.Size = UDim2.fromOffset(340, 70)
box.AutomaticSize = Enum.AutomaticSize.Y
box.BackgroundColor3 = Color3.new(0, 0, 0)
box.BackgroundTransparency = 0.45
box.TextColor3 = Color3.new(1, 1, 1)
box.Font = Enum.Font.Code
box.TextSize = 14
box.TextWrapped = true
box.TextXAlignment = Enum.TextXAlignment.Left
box.TextYAlignment = Enum.TextYAlignment.Top
box.Text = "Sounds: checking..."
box.AutoButtonColor = false
box.Parent = gui
local pad = Instance.new("UIPadding")
pad.PaddingLeft = UDim.new(0, 6)
pad.PaddingRight = UDim.new(0, 6)
pad.PaddingTop = UDim.new(0, 4)
pad.PaddingBottom = UDim.new(0, 4)
pad.Parent = box

box.Activated:Connect(function()
	gui:Destroy()
end)
task.delay(45, function()
	if gui.Parent then
		gui:Destroy()
	end
end)

local joined = os.clock()
local results: { SoundDiagFormat.Result } = {}
local testNote = ""

local function show()
	if box.Parent then
		box.Text = SoundDiagFormat.text(results) .. testNote
	end
end

task.spawn(function()
	task.wait(3)
	local keys = {}
	for key, id in SoundIds do
		if id ~= "" then
			table.insert(keys, key)
		end
	end
	table.sort(keys)

	local sounds: { Sound } = {}
	local pending = #keys
	for _, key in keys do
		local s = Instance.new("Sound")
		s.Name = "Diag_" .. key
		s.SoundId = SoundIds[key]
		s.Volume = 0.01
		s.Parent = SoundService
		table.insert(sounds, s)
		task.spawn(function()
			local status = "Unknown"
			local ok, err = pcall(function()
				ContentProvider:PreloadAsync({ s }, function(_, fetchStatus)
					status = fetchStatus.Name
				end)
			end)
			if not ok then
				status = "Error"
				warn("SoundDiag preload " .. key .. ": " .. tostring(err))
			end
			if status == "Success" and not (s.IsLoaded and s.TimeLength > 0) then
				status = "NotLoaded"
			end
			table.insert(results, { key = key, status = status })
			pending -= 1
		end)
	end
	local deadline = os.clock() + 30
	while pending > 0 and os.clock() < deadline do
		task.wait(0.1)
	end
	for _, r in results do
		if r.status == "Unknown" then
			r.status = "TimedOut"
		end
	end

	for _, s in sounds do
		s:Destroy()
	end

	-- smoke test 4 s after joining, only when the pistol shot loaded
	local wait = 4 - (os.clock() - joined)
	if wait > 0 then
		task.wait(wait)
	end
	local pistolOk = false
	for _, r in results do
		if r.key == "pistol_shot" and r.status == "Success" then
			pistolOk = true
		end
	end
	if pistolOk then
		GunSound.play2D("pistol_shot", 0.6, 1, 1, 1)
		testNote = "\nTest shot played"
	end
	show()
end)
