--!strict
-- Guns on the client (plan Task 4, look notes 6 and 7.3).
--
-- * Crosshair at screen centre; it flashes red for 0.12 s when the server says a shot
--   hit (Remotes.Hit).
-- * Phone: FIRE and RELOAD buttons (TouchButtons slots 1 and 2). FIRE shoots toward
--   what the crosshair (camera ray through the screen centre) is on; holding it keeps
--   firing the rifle. With no gun in hand, FIRE takes the pistol out.
-- * PC: left mouse button shoots toward the mouse (hold for the rifle), R reloads.
-- * Ammo comes from the held Tool's "Ammo" attribute (the server owns it); it shows
--   under FIRE on phones and bottom right on PC.
-- * Tracers: drawn here at once for our own shots; other players' shots arrive by
--   Remotes.Tracer.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Guns = require(Shared:WaitForChild("Guns"))
local Remotes = require(Shared:WaitForChild("Remotes"))
local TouchLayout = require(Shared:WaitForChild("Logic"):WaitForChild("TouchLayout"))
local TouchButtons = require(script.Parent:WaitForChild("TouchButtons"))

local player = Players.LocalPlayer

local CREAM = Color3.fromRGB(255, 240, 200)
local TRACER_COLOR = Color3.fromRGB(255, 58, 42)
local FLASH_COLOR = Color3.fromRGB(255, 176, 80)
local HIT_COLOR = Color3.fromRGB(255, 80, 80)
local TRACER_LIFE = 0.06

---------------------------------------------------------------------------
-- Tracers

local function drawTracer(from: Vector3, to: Vector3)
	local len = (to - from).Magnitude
	if len < 0.1 then
		return
	end
	local p = Instance.new("Part")
	p.Name = "Tracer"
	p.Anchored = true
	p.CanCollide = false
	p.CanTouch = false
	p.CanQuery = false
	p.CastShadow = false
	p.Material = Enum.Material.Neon
	p.Color = TRACER_COLOR
	p.Size = Vector3.new(0.15, 0.15, len)
	p.CFrame = CFrame.lookAt(from, to) * CFrame.new(0, 0, -len / 2)
	p.Parent = workspace
	task.delay(TRACER_LIFE, function()
		p:Destroy()
	end)
end

local function muzzleFlash(tool: Tool)
	local barrel = tool:FindFirstChild("Barrel")
	local muzzle = barrel and barrel:FindFirstChild("Muzzle")
	if not muzzle then
		return
	end
	local light = Instance.new("PointLight")
	light.Color = FLASH_COLOR
	light.Range = 8
	light.Brightness = 4
	light.Parent = muzzle
	task.delay(TRACER_LIFE, function()
		light:Destroy()
	end)
end

Remotes.Tracer.OnClientEvent:Connect(function(from: any, to: any)
	if typeof(from) == "Vector3" and typeof(to) == "Vector3" then
		drawTracer(from, to)
	end
end)

---------------------------------------------------------------------------
-- HUD: crosshair and ammo

local hud = TouchButtons.hud()

local crosshair = Instance.new("Frame")
crosshair.Name = "Crosshair"
crosshair.AnchorPoint = Vector2.new(0.5, 0.5)
crosshair.Position = UDim2.fromScale(0.5, 0.5)
crosshair.Size = UDim2.fromOffset(30, 30)
crosshair.BackgroundTransparency = 1
crosshair.Visible = false
crosshair.Parent = hud

local ticks: { Frame } = {}
local function tick(w: number, h: number, x: number, y: number)
	local f = Instance.new("Frame")
	f.AnchorPoint = Vector2.new(0.5, 0.5)
	f.Size = UDim2.fromOffset(w, h)
	f.Position = UDim2.new(0.5, x, 0.5, y)
	f.BackgroundColor3 = Color3.new(1, 1, 1)
	f.BackgroundTransparency = 0.1
	f.BorderSizePixel = 0
	f.Parent = crosshair
	table.insert(ticks, f)
end
-- four 2 x 8 / 8 x 2 ticks, 6 px from the centre (their near ends), and a 2 x 2 dot
tick(2, 8, 0, -10)
tick(2, 8, 0, 10)
tick(8, 2, -10, 0)
tick(8, 2, 10, 0)
tick(2, 2, 0, 0)

local hitToken = 0
Remotes.Hit.OnClientEvent:Connect(function()
	hitToken += 1
	local mine = hitToken
	for _, f in ticks do
		f.BackgroundColor3 = HIT_COLOR
	end
	task.delay(0.12, function()
		if hitToken == mine then
			for _, f in ticks do
				f.BackgroundColor3 = Color3.new(1, 1, 1)
			end
		end
	end)
end)

-- PC ammo readout, bottom right above the hotbar's level
local pcAmmo = Instance.new("TextLabel")
pcAmmo.Name = "Ammo"
pcAmmo.AnchorPoint = Vector2.new(1, 1)
pcAmmo.Position = UDim2.new(1, -24, 1, -24)
pcAmmo.Size = UDim2.fromOffset(160, 40)
pcAmmo.BackgroundTransparency = 1
pcAmmo.Font = Enum.Font.GothamBlack
pcAmmo.TextColor3 = CREAM
pcAmmo.TextScaled = true
pcAmmo.TextXAlignment = Enum.TextXAlignment.Right
pcAmmo.Visible = false
pcAmmo.Parent = hud
local pcStroke = Instance.new("UIStroke")
pcStroke.Color = Color3.new(0, 0, 0)
pcStroke.Thickness = 2
pcStroke.Transparency = 0.3
pcStroke.Parent = pcAmmo

---------------------------------------------------------------------------
-- The held gun

local function heldGun(): (Tool?, string?)
	local char = player.Character
	if not char then
		return nil, nil
	end
	local tool = char:FindFirstChildOfClass("Tool")
	if not tool then
		return nil, nil
	end
	local id = tool:GetAttribute("Gun")
	if type(id) ~= "string" or Guns[id] == nil then
		return nil, nil
	end
	return tool, id
end

local function alive(): boolean
	local char = player.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	return hum ~= nil and hum.Health > 0 and hum.SeatPart == nil
end

local reloadAskedAt = -math.huge

local function requestReload()
	if os.clock() - reloadAskedAt < 0.5 then
		return -- already asked; the server's "Reloading" may not have arrived yet
	end
	local tool, id = heldGun()
	if not tool or not id then
		return
	end
	if tool:GetAttribute("Reloading") == true then
		return
	end
	if (tool:GetAttribute("Ammo") or 0) >= Guns[id].mag then
		return
	end
	reloadAskedAt = os.clock()
	Remotes.Reload:FireServer(id)
end

-- Equip the first gun in the backpack (FIRE with empty hands on a phone).
local function equipPistol()
	local char = player.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	local backpack = player:FindFirstChildOfClass("Backpack")
	if not hum or not backpack then
		return
	end
	for _, tool in backpack:GetChildren() do
		if tool:IsA("Tool") and tool:GetAttribute("Gun") == "pistol" then
			hum:EquipTool(tool)
			return
		end
	end
end

---------------------------------------------------------------------------
-- Shooting

local lastShot = -math.huge
local triggerDown = false
local shotThisPress = false
local aimAtMouse = false

local function aimRay(): Ray?
	local cam = workspace.CurrentCamera
	if not cam then
		return nil
	end
	if aimAtMouse then
		local m = UserInputService:GetMouseLocation()
		return cam:ViewportPointToRay(m.X, m.Y)
	end
	local v = cam.ViewportSize
	return cam:ViewportPointToRay(v.X / 2, v.Y / 2)
end

local function tryFire()
	local tool, id = heldGun()
	if not tool or not id or not alive() then
		return
	end
	local gun = Guns[id]
	if not gun.auto and shotThisPress then
		return
	end
	if tool:GetAttribute("Reloading") == true then
		return
	end
	local now = os.clock()
	-- the server allows 10% slack (Combat.canFire); we fire at the true rate
	if now - lastShot < 1 / gun.rate then
		return
	end
	if (tool:GetAttribute("Ammo") or 0) <= 0 then
		shotThisPress = true
		requestReload()
		return
	end
	local char = player.Character :: Model
	local barrel = tool:FindFirstChild("Barrel")
	local muzzle = barrel and barrel:FindFirstChild("Muzzle") :: Attachment?
	local head = char:FindFirstChild("Head") :: BasePart?
	if not head then
		return
	end
	local origin = if muzzle then muzzle.WorldPosition else head.Position
	-- the muzzle must be near the head for the server to accept the shot
	if (origin - head.Position).Magnitude > 5 then
		origin = head.Position
	end

	local ray = aimRay()
	if not ray then
		return
	end
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = { char }
	params.IgnoreWater = true
	-- camera ray: what the crosshair is on (the camera sits behind the player)
	local camReach = gun.range + (ray.Origin - head.Position).Magnitude
	local camHit = workspace:Raycast(ray.Origin, ray.Direction.Unit * camReach, params)
	local aim = if camHit then camHit.Position else ray.Origin + ray.Direction.Unit * camReach
	local toAim = aim - origin
	if toAim.Magnitude > gun.range then
		aim = origin + toAim.Unit * gun.range
	end

	lastShot = now
	shotThisPress = true
	Remotes.Fire:FireServer(id, origin, aim)

	-- our own tracer, now: from the muzzle to what the server's ray (head toward aim)
	-- will most likely hit
	local fromHead = aim - head.Position
	local endPos = aim
	if fromHead.Magnitude > 0.05 then
		local r = workspace:Raycast(head.Position, fromHead.Unit * gun.range, params)
		endPos = if r then r.Position else head.Position + fromHead.Unit * gun.range
	end
	drawTracer(origin, endPos)
	muzzleFlash(tool)
end

local function pressTrigger(fromMouse: boolean)
	aimAtMouse = fromMouse
	if not heldGun() then
		if not fromMouse then
			equipPistol()
		end
		return
	end
	triggerDown = true
	shotThisPress = false
	tryFire()
end

local function releaseTrigger()
	triggerDown = false
	shotThisPress = false
end

RunService.Heartbeat:Connect(function()
	if triggerDown then
		tryFire()
	end
end)

---------------------------------------------------------------------------
-- Buttons and keys

local fireButton = TouchButtons.add("Shoot", "FIRE", TouchLayout.SHOOT, function()
	pressTrigger(false)
end, releaseTrigger)
fireButton.BackgroundColor3 = Color3.fromRGB(200, 48, 40)
fireButton.BackgroundTransparency = 0.25
-- the label sits a little high to leave room for the ammo line under it
local fireLabel = fireButton:FindFirstChild("Label") :: TextLabel
fireLabel.Position = UDim2.fromScale(0.5, 0.42)
fireLabel.Size = UDim2.fromScale(0.75, 0.32)

local touchAmmo = Instance.new("TextLabel")
touchAmmo.Name = "Ammo"
touchAmmo.BackgroundTransparency = 1
touchAmmo.AnchorPoint = Vector2.new(0.5, 0.5)
touchAmmo.Position = UDim2.fromScale(0.5, 0.7)
touchAmmo.Size = UDim2.fromScale(0.6, 0.18)
touchAmmo.Font = Enum.Font.GothamBlack
touchAmmo.TextColor3 = CREAM
touchAmmo.TextScaled = true
touchAmmo.Text = ""
touchAmmo.ZIndex = 6
touchAmmo.Parent = fireButton

TouchButtons.add("Reload", "RELOAD", TouchLayout.RELOAD, requestReload)

UserInputService.InputBegan:Connect(function(input: InputObject, processed: boolean)
	if processed then
		return
	end
	if input.UserInputType == Enum.UserInputType.MouseButton1 then
		pressTrigger(true)
	elseif input.KeyCode == Enum.KeyCode.R then
		requestReload()
	end
end)
UserInputService.InputEnded:Connect(function(input: InputObject)
	if input.UserInputType == Enum.UserInputType.MouseButton1 then
		releaseTrigger()
	end
end)

---------------------------------------------------------------------------
-- Ammo readout and crosshair visibility, every frame (cheap: a few attribute reads)

RunService.RenderStepped:Connect(function()
	local tool, id = heldGun()
	if tool and id then
		local text: string
		if tool:GetAttribute("Reloading") == true then
			text = "..."
		else
			text = string.format("%d/%d", tool:GetAttribute("Ammo") or 0, Guns[id].mag)
		end
		touchAmmo.Text = text
		pcAmmo.Text = text
		pcAmmo.Visible = not TouchButtons.isTouch
		crosshair.Visible = true
	else
		touchAmmo.Text = ""
		pcAmmo.Visible = false
		crosshair.Visible = TouchButtons.isTouch
		if triggerDown then
			releaseTrigger()
		end
	end
end)
