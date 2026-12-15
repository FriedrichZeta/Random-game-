--!strict
-- Guns on the client (plan Task 4, look notes 6 and 7.3).
--
-- * Crosshair at screen centre; it flashes red for 0.12 s when the server says a shot
--   hit (Remotes.Hit).
-- * Phone: FIRE and RELOAD buttons (Layout "Shoot" and "Reload"). FIRE shoots toward
--   what the crosshair (camera ray through the screen centre) is on; holding it keeps
--   firing the rifle. With no gun in hand, FIRE takes the pistol out.
-- * Phone: the GUN button (Layout "Gun") switches pistol / rifle and shows the gun it
--   switches to; Roblox's hotbar is hidden on phones. PC keeps the hotbar (1 / 2).
-- * Shots keep the server's floor across guns (Combat.canFireAfter): after a swap,
--   the gun that fired last sets the gap.
-- * PC: left mouse button shoots toward the mouse (hold for the rifle), R reloads.
-- * Ammo comes from the held Tool's "Ammo" attribute (the server owns it); it shows
--   under FIRE on phones and bottom right on PC.
-- * Effects and sounds (GunFx, gun polish notes 2 and 3.6): drawn here at once for
--   our own shots; other players' shots arrive by Remotes.Tracer.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local StarterGui = game:GetService("StarterGui")
local UserInputService = game:GetService("UserInputService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Guns = require(Shared:WaitForChild("Guns"))
local Remotes = require(Shared:WaitForChild("Remotes"))
local TouchButtons = require(script.Parent:WaitForChild("TouchButtons"))
local GunFx = require(script.Parent:WaitForChild("GunFx"))

local player = Players.LocalPlayer

local CREAM = Color3.fromRGB(255, 240, 200)
local HIT_COLOR = Color3.fromRGB(255, 80, 80)

---------------------------------------------------------------------------
-- Other players' shots (gun polish notes 2.0): flash, streak, impact and sound

Remotes.Tracer.OnClientEvent:Connect(function(gunId: any, from: any, to: any, normal: any, hit: any)
	if typeof(from) ~= "Vector3" or typeof(to) ~= "Vector3" then
		return
	end
	local id = if type(gunId) == "string" and Guns[gunId] then gunId else "pistol"
	local n = if typeof(normal) == "Vector3" then normal else nil
	local h = if typeof(hit) == "Instance" then hit else nil
	GunFx.otherShot(id, from, to, n, h)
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
Remotes.Hit.OnClientEvent:Connect(function(isHead: any)
	GunFx.hitTick(isHead == true)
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

-- Equip a gun from the backpack (FIRE with empty hands, or the GUN button).
local function equip(gunId: string)
	local char = player.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	local backpack = player:FindFirstChildOfClass("Backpack")
	if not hum or not backpack or hum.Health <= 0 then
		return
	end
	for _, tool in backpack:GetChildren() do
		if tool:IsA("Tool") and tool:GetAttribute("Gun") == gunId then
			hum:EquipTool(tool)
			return
		end
	end
end

local function equipPistol()
	equip("pistol")
end

-- The gun the GUN button switches to: the rifle unless the rifle is in hand.
local function otherGun(): string
	local _, id = heldGun()
	return if id == "rifle" then "pistol" else "rifle"
end

---------------------------------------------------------------------------
-- Shooting

local lastShot = -math.huge
local lastRate = math.huge -- the rate of the gun that fired last (the server's floor)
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
	-- the server allows 10% slack (Combat.canFire); we fire at the true rate. After a
	-- swap, the gun that fired last sets the gap too (Combat.canFireAfter).
	if now - lastShot < math.max(1 / gun.rate, 1 / lastRate) then
		return
	end
	if (tool:GetAttribute("Ammo") or 0) <= 0 then
		if not shotThisPress then
			GunFx.emptyClick() -- once per trigger press
		end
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
	-- the muzzle must be near the head for the server to use it (the server allows 6
	-- studs plus a margin for its late view of a moving head; Combat.shotOrigin)
	if (origin - head.Position).Magnitude > 5.5 then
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
	lastRate = gun.rate
	shotThisPress = true
	Remotes.Fire:FireServer(id, origin, aim)

	-- our own effects, now: from the muzzle to what the server's ray (head toward aim)
	-- will most likely hit
	local fromHead = aim - head.Position
	local endPos = aim
	local hit: RaycastResult? = nil
	if fromHead.Magnitude > 0.05 then
		hit = workspace:Raycast(head.Position, fromHead.Unit * gun.range, params)
		endPos = if hit then hit.Position else head.Position + fromHead.Unit * gun.range
	end
	GunFx.ownShot(tool, id, origin, endPos, hit)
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

local fireButton = TouchButtons.add("Shoot", "FIRE", function()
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

TouchButtons.add("Reload", "RELOAD", requestReload)

-- Phones: the GUN button switches pistol / rifle and replaces Roblox's hotbar, which
-- sat at the bottom centre between our buttons. PC keeps the hotbar (keys 1 and 2).
local gunButton = TouchButtons.add("Gun", "RIFLE", function()
	equip(otherGun())
end)
gunButton.Visible = false
local gunLabel = gunButton:FindFirstChild("Label") :: TextLabel
gunLabel.Size = UDim2.fromScale(0.86, 0.34)
if TouchButtons.isTouch then
	task.spawn(function()
		-- SetCoreGuiEnabled can fail while the core scripts are still starting
		for _ = 1, 10 do
			local ok = pcall(function()
				StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.Backpack, false)
			end)
			if ok then
				return
			end
			task.wait(1)
		end
	end)
end

UserInputService.InputBegan:Connect(function(input: InputObject, processed: boolean)
	if processed then
		return
	end
	if input.UserInputType == Enum.UserInputType.MouseButton1 then
		pressTrigger(true)
	elseif input.KeyCode == Enum.KeyCode.R then
		requestReload()
	elseif TouchButtons.isTouch and input.KeyCode == Enum.KeyCode.One then
		equip("pistol") -- touchscreen laptops: the hotbar (and its keys) is hidden
	elseif TouchButtons.isTouch and input.KeyCode == Enum.KeyCode.Two then
		equip("rifle")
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
	gunButton.Visible = TouchButtons.isTouch and alive()
	gunLabel.Text = string.upper(Guns[otherGun()].name)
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
