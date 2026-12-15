-- Mystery weapon chest at the base plaza. Hold E / tap the prompt to open it: the lid
-- swings up, a roulette of weapon names spins above it, slowing down, and lands on a
-- weapon decided here on the server. One player at a time, then a short cooldown.
-- The winning gun is given on the server (LoadoutApi.grant); ChestResult (RemoteEvent)
-- only tells the winner's client which one it was.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local ChestLogic = require(Shared.Logic.ChestLogic)
local MapKit = require(Shared.MapKit)
local LoadoutApi = require(script.Parent.LoadoutApi)

while not workspace:GetAttribute("MapReady") do
	workspace:GetAttributeChangedSignal("MapReady"):Wait()
end

---------------------------------------------------------------- the prop

local place = ChestLogic.PLACE
local spec = ChestLogic.parts(place, 0)

local chest = Instance.new("Model")
chest.Name = "MysteryChest"
chest.ModelStreamingMode = Enum.ModelStreamingMode.Atomic
local lid = Instance.new("Model")
lid.Name = "Lid"
lid.Parent = chest

local built = {}
for i, p in spec.parts do
	local part = MapKit.makePart(p)
	part.Parent = if p.lid then lid else chest
	built[i] = part
end
local body = built[spec.promptPart]
chest.PrimaryPart = body

local h = spec.hinge
local hingeCF = CFrame.new(h.pos.x, h.pos.y, h.pos.z) * CFrame.Angles(0, math.rad(h.yaw), 0)
lid.WorldPivot = hingeCF

local light = MapKit.addLight(built[spec.lightPart], ChestLogic.LIGHT)
local idleBrightness = light.Brightness

-- prompt on the front of the chest
local promptAt = Instance.new("Attachment")
promptAt.Name = "PromptAttachment"
promptAt.Position = Vector3.new(0, 1.2, -1.6)
promptAt.Parent = body
local prompt = Instance.new("ProximityPrompt")
prompt.Name = "OpenPrompt"
prompt.ActionText = "Open Chest"
prompt.ObjectText = "Mystery Chest"
prompt.HoldDuration = 0.4
prompt.MaxActivationDistance = 8
prompt.RequiresLineOfSight = false -- it can be opened over the sandbags from inside the ring
prompt.Parent = promptAt

-- roulette display above the chest
local boardAt = Instance.new("Attachment")
boardAt.Name = "BoardAttachment"
boardAt.Position = Vector3.new(0, 4.2, 0)
boardAt.Parent = body
local board = Instance.new("BillboardGui")
board.Name = "Roulette"
board.AlwaysOnTop = true
board.LightInfluence = 0
board.MaxDistance = 120
board.Size = UDim2.fromOffset(320, 64)
board.StudsOffset = Vector3.new(0, 0, 0)
board.Enabled = false
board.Parent = boardAt
local frame = Instance.new("Frame")
frame.Size = UDim2.fromScale(1, 1)
frame.BackgroundColor3 = Color3.fromRGB(14, 12, 12)
frame.BackgroundTransparency = 0.35
frame.Parent = board
local frameCorner = Instance.new("UICorner")
frameCorner.CornerRadius = UDim.new(0.2, 0)
frameCorner.Parent = frame
local label = Instance.new("TextLabel")
label.Name = "Weapon"
label.BackgroundTransparency = 1
label.Size = UDim2.new(1, -16, 1, -8)
label.Position = UDim2.fromOffset(8, 4)
label.Font = Enum.Font.GothamBlack
label.TextScaled = true
label.TextColor3 = Color3.fromRGB(240, 236, 228)
label.Text = ""
label.Parent = frame
local labelStroke = Instance.new("UIStroke")
labelStroke.Color = Color3.fromRGB(0, 0, 0)
labelStroke.Thickness = 2
labelStroke.Parent = label

chest.Parent = workspace:FindFirstChild("Map") or workspace

---------------------------------------------------------------- remote for the weapons task

local remotes = ReplicatedStorage:FindFirstChild("Remotes")
if not remotes then
	remotes = Instance.new("Folder")
	remotes.Name = "Remotes"
	remotes.Parent = ReplicatedStorage
end
local chestResult = remotes:FindFirstChild("ChestResult")
if not chestResult then
	chestResult = Instance.new("RemoteEvent")
	chestResult.Name = "ChestResult"
	chestResult.Parent = remotes
end

---------------------------------------------------------------- the roll

local angle = Instance.new("NumberValue")
angle.Value = 0
angle.Changed:Connect(function(v)
	lid:PivotTo(hingeCF * CFrame.Angles(math.rad(v), 0, 0))
end)

local function swingLid(to: number, seconds: number)
	local tween = TweenService:Create(angle, TweenInfo.new(seconds, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { Value = to })
	tween:Play()
	tween.Completed:Wait()
end

local random = Random.new()
local function rng(): number
	return random:NextNumber()
end

local busy = false
local lastWinner: string? = nil

local function roll(player: Player)
	-- decided up front, on the server
	local winner = ChestLogic.pick(rng, ChestLogic.WEAPONS, lastWinner) :: string
	lastWinner = winner
	local names = ChestLogic.spinNames(rng, ChestLogic.WEAPONS, winner, ChestLogic.SPIN_STEPS)
	local delays = ChestLogic.spinSchedule(ChestLogic.SPIN_TIME, ChestLogic.SPIN_STEPS - 1)

	light.Brightness = idleBrightness * 2
	light:SetAttribute("BaseBrightness", idleBrightness * 2)
	swingLid(ChestLogic.LID_OPEN, 0.6)

	board.Size = UDim2.fromOffset(320, 64)
	label.TextColor3 = Color3.fromRGB(240, 236, 228)
	board.Enabled = true
	for i, name in names do
		label.Text = name
		if i < #names then
			task.wait(delays[i])
		end
	end

	-- settle: the winner, large and gold
	board.Size = UDim2.fromOffset(460, 110)
	label.TextColor3 = Color3.fromRGB(255, 196, 72)
	if player.Parent then
		-- the server hands over the gun where the roll is decided; the client only hears of it
		local ok, err = pcall(LoadoutApi.grant, player, winner)
		if not ok then
			warn("[ZombieRuins] gun grant failed: " .. tostring(err))
		end
		chestResult:FireClient(player, winner)
	end
	task.wait(ChestLogic.SHOW_TIME)

	board.Enabled = false
	label.Text = ""
	swingLid(0, 0.8)
	light.Brightness = idleBrightness
	light:SetAttribute("BaseBrightness", idleBrightness)
	task.wait(ChestLogic.COOLDOWN)
end

prompt.Triggered:Connect(function(player)
	if busy then
		return
	end
	busy = true
	prompt.Enabled = false
	local ok, err = pcall(roll, player)
	if not ok then
		warn("[ZombieRuins] chest roll failed: " .. tostring(err))
		board.Enabled = false
		angle.Value = 0
	end
	busy = false
	prompt.Enabled = true
end)

print(string.format("[ZombieRuins] mystery chest ready at (%.1f, %.1f): %d parts", place.x, place.z, #spec.parts))
