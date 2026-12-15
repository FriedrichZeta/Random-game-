-- Gun input and feel on the client: FIRE / RELOAD / SWAP buttons on phones, mouse and keys
-- on PC, camera recoil (per-frame deltas only, never a read-back-and-rewrite of the whole
-- CFrame), the hand kick, local effects for the player's own shots and the effects of
-- everyone else's shots from the server's Shot event. The server decides ammo, hits and
-- damage; this script only asks (Fire, Reload) and shows what the server confirms
-- (AmmoSync). Notes: docs/superpowers/specs/2026-12-15-zombie-ruins-guns-look.md,
-- sections 3, 5 and 6.

local ContextActionService = game:GetService("ContextActionService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local StarterGui = game:GetService("StarterGui")
local UserInputService = game:GetService("UserInputService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Guns = require(Shared:WaitForChild("Guns"))
local GunLogic = require(Shared.Logic:WaitForChild("GunLogic"))
local GunHud = require(Shared.Logic:WaitForChild("GunHud"))
local Recoil = require(Shared.Logic:WaitForChild("Recoil"))
local GunFx = require(script.Parent:WaitForChild("GunFx"))
local GunSound = require(script.Parent:WaitForChild("GunSound"))
local GunCommon = require(script.Parent:WaitForChild("GunCommon"))

local remotes = ReplicatedStorage:WaitForChild("GunRemotes")
local FireRemote = remotes:WaitForChild("Fire") :: RemoteEvent
local ReloadRemote = remotes:WaitForChild("Reload") :: RemoteEvent
local ShotRemote = remotes:WaitForChild("Shot") :: RemoteEvent
local AmmoSyncRemote = remotes:WaitForChild("AmmoSync") :: RemoteEvent
local ExplodeRemote = remotes:WaitForChild("Explode") :: RemoteEvent

local player = Players.LocalPlayer
local gunFxFolder = workspace:WaitForChild("GunFx")
local isTouch = UserInputService.TouchEnabled

local MUZZLE_REACH = 5.5 -- the muzzle must be this close to the head, else the shot starts at the head
local TOUCH_DEG_PER_PX = 0.22
local MAX_DRAG_DEG = 25

---------------------------------------------------------------------------- state

local tool: Tool? = nil
local gun: any = nil
local muzzleAtt: Attachment? = nil
local ejectAtt: Attachment? = nil
local backblastAtt: Attachment? = nil
local ammo = { mag = 0, reserve = 0, reloading = false }
local lastShot = -math.huge
local firing = false
local shotCount = 0
local toolConnections: { RBXScriptConnection } = {}

local recoil = Recoil.new()
local recoilStats = Guns.pistol.recoil -- the table the offset in flight decays with
local shakes: { { t0: number, A: number, lastP: number, lastY: number } } = {}
local handK = 0
local grip: Weld? = nil
local baseC0: CFrame? = nil
local dragDX, dragDY = 0, 0

local rayParams = RaycastParams.new()
rayParams.FilterType = Enum.RaycastFilterType.Exclude
rayParams.IgnoreWater = true

---------------------------------------------------------------------------- helpers

local function character(): Model?
	return player.Character
end

local function humanoid(): Humanoid?
	local c = character()
	return c and c:FindFirstChildOfClass("Humanoid")
end

local function humanoidModel(inst: Instance): Model?
	local m = inst:FindFirstAncestorWhichIsA("Model")
	while m do
		if m:FindFirstChildOfClass("Humanoid") then
			return m
		end
		m = m:FindFirstAncestorWhichIsA("Model")
	end
	return nil
end

-- First collidable surface (or Humanoid body) along a ray, like the server's cast.
local function trace(origin: Vector3, vec: Vector3): RaycastResult?
	local list: { Instance } = { gunFxFolder }
	local c = character()
	if c then
		table.insert(list, c)
	end
	rayParams.FilterDescendantsInstances = list
	for _ = 1, 8 do
		local r = workspace:Raycast(origin, vec, rayParams)
		if not r then
			return nil
		end
		local model = humanoidModel(r.Instance)
		if model then
			local hum = model:FindFirstChildOfClass("Humanoid")
			if hum and hum.Health > 0 then
				return r
			end
			table.insert(list, model)
		elseif r.Instance.CanCollide then
			return r
		else
			table.insert(list, r.Instance)
		end
		rayParams.FilterDescendantsInstances = list
	end
	return nil
end

-- the point under the crosshair (screen centre), 1000 studs out when nothing is there
local function aimPoint(): (Vector3, Vector3)
	local cam = workspace.CurrentCamera :: Camera
	local size = cam.ViewportSize
	local ray = cam:ViewportPointToRay(size.X / 2, size.Y / 2)
	local hit = trace(ray.Origin, ray.Direction * 1000)
	return if hit then hit.Position else ray.Origin + ray.Direction * 1000, ray.Direction
end

local function stopFiring()
	firing = false
end

local function updateToolVisuals()
	-- the plasma cell shows the charge; the rocket's warhead shows it is loaded (own gun only)
	local t = tool
	if not t or not gun then
		return
	end
	if gun.id == "plasma" then
		local cell = t:FindFirstChild("CellTube")
		if cell and cell:IsA("BasePart") then
			cell.Transparency = 0.85 - 0.5 * ammo.mag / gun.mag
		end
	elseif gun.id == "rocket" then
		local show = if ammo.mag > 0 then 0 else 1
		for _, name in { "WarheadBody", "WarheadTip" } do
			local p = t:FindFirstChild(name)
			if p and p:IsA("BasePart") then
				p.Transparency = show
			end
		end
	end
end

---------------------------------------------------------------------------- equip / unequip

local function restoreGrip()
	if grip and baseC0 and grip.Parent then
		grip.C0 = baseC0
	end
	grip, baseC0, handK = nil, nil, 0
end

local function onUnequip()
	local old = gun
	stopFiring()
	for _, c in toolConnections do
		c:Disconnect()
	end
	table.clear(toolConnections)
	if old then
		GunSound.stop2D(old.sounds.reload)
	end
	restoreGrip()
	tool, gun, muzzleAtt, ejectAtt, backblastAtt = nil, nil, nil, nil, nil
end

local function readAttributes(t: Tool)
	ammo.mag = t:GetAttribute("Mag") or 0
	ammo.reserve = t:GetAttribute("Reserve") or 0
	ammo.reloading = t:GetAttribute("Reloading") == true
end

local function onReloadStart(t: Tool, g: any, magAtStart: number)
	GunSound.play2D(g.sounds.reload, 0.55, 1, 1, 1)
	if g.casing == "reload" then
		-- the revolver's spent cases drop out at 0.60 s (the eject rod push)
		local fired = math.min(6, g.mag - magAtStart)
		task.delay(0.6, function()
			if tool == t and ammo.reloading and ejectAtt then
				for _ = 1, fired do
					GunFx.casing(g.id, ejectAtt.WorldCFrame, Vector3.zero, true)
				end
			end
		end)
	elseif g.id == "plasma" and ejectAtt then
		GunFx.plasmaVent(ejectAtt.WorldCFrame)
	end
end

local function onEquip(t: Tool)
	if tool == t then
		return
	end
	if tool then
		onUnequip()
	end
	local id = t:GetAttribute("GunId")
	local g = if type(id) == "string" then Guns[id] else nil
	if not g then
		return
	end
	tool, gun = t, g
	muzzleAtt = t:FindFirstChild("Muzzle", true) :: Attachment?
	ejectAtt = t:FindFirstChild("Eject", true) :: Attachment?
	backblastAtt = t:FindFirstChild("Backblast", true) :: Attachment?
	readAttributes(t)
	lastShot = os.clock() - g.interval + math.min(0.3, g.interval) -- a short equip delay
	shotCount = 0
	updateToolVisuals()
	GunSound.play2D(g.sounds.equip, 0.5, 0.97, 1.03, 1)

	table.insert(
		toolConnections,
		t:GetAttributeChangedSignal("Reloading"):Connect(function()
			local was = ammo.reloading
			ammo.reloading = t:GetAttribute("Reloading") == true
			if ammo.reloading and not was then
				stopFiring()
				onReloadStart(t, g, ammo.mag)
			elseif was and not ammo.reloading then
				updateToolVisuals()
			end
		end)
	)
	for _, name in { "Mag", "Reserve" } do
		table.insert(
			toolConnections,
			t:GetAttributeChangedSignal(name):Connect(function()
				ammo.mag = t:GetAttribute("Mag") or 0
				ammo.reserve = t:GetAttribute("Reserve") or 0
				updateToolVisuals()
			end)
		)
	end

	-- the RightGrip weld Roblox makes in the hand: save its C0 for the kick
	task.spawn(function()
		local c = character()
		local hand = c and (c:FindFirstChild("RightHand") or c:FindFirstChild("Right Arm"))
		local w = hand and hand:WaitForChild("RightGrip", 3)
		if w and w:IsA("Weld") and tool == t then
			grip = w
			baseC0 = w.C0
		end
	end)
end

local function watchCharacter(c: Model)
	local function check(child: Instance)
		if child:IsA("Tool") and child:GetAttribute("GunId") then
			onEquip(child)
		end
	end
	c.ChildAdded:Connect(check)
	c.ChildRemoved:Connect(function(child)
		if child == tool then
			onUnequip()
		end
	end)
	for _, child in c:GetChildren() do
		check(child)
	end
	local hum = c:WaitForChild("Humanoid", 10) :: Humanoid?
	if hum then
		hum.Died:Connect(function()
			stopFiring()
			if gun then
				GunSound.stop2D(gun.sounds.reload)
			end
		end)
	end
end

player.CharacterAdded:Connect(watchCharacter)
if player.Character then
	task.spawn(watchCharacter, player.Character)
end

AmmoSyncRemote.OnClientEvent:Connect(function(gunId: string, mag: number, reserve: number, reloading: boolean)
	if gun and gun.id == gunId then
		ammo.mag, ammo.reserve = mag, reserve
		if ammo.reloading and not reloading then
			ammo.reloading = false
		end
		updateToolVisuals()
	end
end)

---------------------------------------------------------------------------- shooting

local function ownCasing()
	local g, e = gun, ejectAtt
	if not g or not e then
		return
	end
	local root = (character() :: Model):FindFirstChild("HumanoidRootPart") :: BasePart?
	local v = if root then root.AssemblyLinearVelocity else Vector3.zero
	if g.casing == "shot" or (g.casing == "everyOther" and shotCount % 2 == 0) then
		GunFx.casing(g.id, e.WorldCFrame, v)
	elseif g.casing == "pump" or g.casing == "bolt" then
		local delay = if g.casing == "pump" then 0.46 else 0.55
		local t = tool
		task.delay(delay, function()
			if tool == t and ejectAtt then
				GunFx.casing(g.id, ejectAtt.WorldCFrame, v)
			end
		end)
	end
end

local function shoot(): boolean
	local t, g = tool, gun
	local c = character()
	local hum = humanoid()
	if not t or not g or not c or not hum or hum.Health <= 0 then
		return false
	end
	local head = c:FindFirstChild("Head") :: BasePart?
	local root = c:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not head or not root then
		return false
	end
	-- origin: the muzzle if it is close to the head, else the head
	local origin = head.Position
	if muzzleAtt then
		local m = muzzleAtt.WorldPosition
		if (m - head.Position).Magnitude <= MUZZLE_REACH then
			origin = m
		end
	end
	local target, camDir = aimPoint()
	local vec = target - origin
	local aim = if vec.Magnitude > 2 then vec.Unit else camDir
	local seed = math.random(1, 2147483646)
	FireRemote:FireServer(g.id, origin, aim, seed)

	-- the same spread sample as the server's (same seed), so tracers and hits agree
	local vel = root.AssemblyLinearVelocity
	local speed = Vector3.new(vel.X, 0, vel.Z).Magnitude
	local spread = GunLogic.currentSpread(g, speed, hum.FloorMaterial == Enum.Material.Air, Guns.WALK_SPEED)
	local random = Random.new(seed)
	local rng = function()
		return random:NextNumber()
	end

	if g.id == "rocket" then
		GunFx.flash(g.id, origin, origin + aim * 10, true)
		if backblastAtt then
			GunFx.backblast(backblastAtt.WorldCFrame)
		end
	else
		local dirs
		if g.pellets > 1 then
			dirs = GunLogic.pelletFan(aim.X, aim.Y, aim.Z, rng, spread, g.pellets)
		else
			local x, y, z = GunLogic.coneDirection(aim.X, aim.Y, aim.Z, rng, spread)
			dirs = { { x, y, z } }
		end
		local hits = {}
		for _, d in dirs do
			local dir = Vector3.new(d[1], d[2], d[3])
			local r = trace(origin, dir * g.range)
			if r then
				local kind = if humanoidModel(r.Instance) then 2 else 1
				table.insert(hits, { (r.Position - origin).Magnitude, r.Position, r.Normal, kind, r.Instance })
			else
				table.insert(hits, { g.range, origin + dir * g.range, -dir, 0, nil })
			end
		end
		table.sort(hits, function(a, b)
			return a[1] < b[1]
		end)
		local drawn = if g.falloff then g.falloff.pelletsDrawn else 1
		local out = {}
		for i = 1, math.min(drawn, #hits) do
			out[i] = { hits[i][2], hits[i][3], hits[i][4], hits[i][5] }
		end
		GunFx.shotOwn(g.id, origin, out)
		for _, h in out do
			if h[3] == 1 and GunSound.allow("impactSound", 6) and (h[1] - origin).Magnitude < 80 then
				GunSound.play3D("impact_concrete", h[1], 0.6, 4, 70, 0.88, 1.12)
			end
		end
	end

	GunSound.play2D(g.sounds.shot, g.sounds.ownVolume, 0.95, 1.05, g.sounds.ownVoices)
	recoilStats = g.recoil
	Recoil.kick(recoil, g.recoil, math.random())
	handK = 1
	ownCasing()
	shotCount += 1
	if g.id == "rocket" then
		-- the warhead is gone until the reload finishes
		for _, name in { "WarheadBody", "WarheadTip" } do
			local p = t:FindFirstChild(name)
			if p and p:IsA("BasePart") then
				p.Transparency = 1
			end
		end
	end
	return true
end

-- One request to fire (press, or the auto-fire loop). Only the server's AmmoSync changes
-- the ammo we show; here the count is read, never predicted.
local function tryFire(isPress: boolean)
	local g = gun
	if not tool or not g then
		return
	end
	if ammo.reloading then
		return
	end
	if ammo.mag <= 0 then
		if isPress then
			GunSound.play2D(g.sounds.empty, 0.6, if g.id == "shotgun" or g.id == "sniper" or g.id == "rocket" then 0.8 else 0.95, if g.id == "shotgun" or g.id == "sniper" or g.id == "rocket" then 0.8 else 1.05, 1)
		end
		return
	end
	local now = os.clock()
	-- the client waits the full interval; the server's 15% tolerance absorbs network jitter
	if now - lastShot < g.interval then
		return
	end
	if shoot() then
		lastShot = now
	end
end

local function requestReload()
	local g = gun
	if not tool or not g or ammo.reloading or ammo.mag >= g.mag or ammo.reserve <= 0 then
		return
	end
	stopFiring()
	ReloadRemote:FireServer(g.id)
end

local function cycleGun(step: number)
	local list = GunCommon.carried()
	if #list < 2 then
		return
	end
	local current = 1
	for i, t in list do
		if t == tool then
			current = i
		end
	end
	local nextTool = list[(current - 1 + step) % #list + 1]
	local hum = humanoid()
	if hum and nextTool ~= tool then
		stopFiring()
		hum:EquipTool(nextTool)
	end
end

---------------------------------------------------------------------------- remote shots and blasts

local function shotRemote(shooterId: number, gunId: string, origin: Vector3, hits: { { any } }, rocketId: number?)
	local g = Guns[gunId]
	if not g then
		return
	end
	local cam = workspace.CurrentCamera
	local dist = if cam then (origin - cam.CFrame.Position).Magnitude else 0
	local mine = shooterId == player.UserId
	if gunId == "rocket" then
		local first = hits[1]
		if first and rocketId then
			GunFx.rocketFly(rocketId, origin, (first[1] - origin).Unit)
		end
		if not mine then
			GunFx.flash(gunId, origin, first and first[1] or origin, false)
			if GunSound.allow("shotRemote", 12) then
				GunSound.play3D(g.sounds.shot, origin, 1, 8, 400, 0.95, 1.05)
			end
		end
		return
	end
	GunFx.shotRemote(gunId, origin, hits)
	if GunSound.allow("shotRemote", 12) then
		local speed = if dist > 150 then 0.9 else 1
		GunSound.play3D(g.sounds.shot, origin, 1, 8, if gunId == "sniper" then 400 else 300, 0.95 * speed, 1.05 * speed)
	end
	for _, h in hits do
		if h[3] == 1 and (h[1] - origin).Magnitude > 0 and cam and (h[1] - cam.CFrame.Position).Magnitude < 80 and GunSound.allow("impactSound", 6) then
			GunSound.play3D("impact_concrete", h[1], 0.6, 4, 70, 0.88, 1.12)
		end
	end
end
ShotRemote.OnClientEvent:Connect(function(shooterId, gunId, origin, hits, rocketId)
	if type(gunId) == "string" and typeof(origin) == "Vector3" and type(hits) == "table" then
		shotRemote(shooterId, gunId, origin, hits, rocketId)
	end
end)

ExplodeRemote.OnClientEvent:Connect(function(id: number, pos: Vector3, normal: Vector3)
	GunFx.explode(id, pos, normal)
	GunSound.play3D("rocket_explode", pos, 1, 10, 450, 0.95, 1.05)
	local cam = workspace.CurrentCamera
	if cam then
		local A = Recoil.shakeAmplitude((pos - cam.CFrame.Position).Magnitude)
		if A > 0 and #shakes < 3 then
			table.insert(shakes, { t0 = os.clock(), A = A, lastP = 0, lastY = 0 })
		end
	end
end)

---------------------------------------------------------------------------- camera: per-frame deltas only

local function userSensitivity(): number
	local ok, v = pcall(function()
		return UserSettings():GetService("UserGameSettings").MouseSensitivity
	end)
	return if ok and type(v) == "number" and v > 0 then v else 1
end

RunService:BindToRenderStep("GunCamera", Enum.RenderPriority.Camera.Value + 1, function(dt)
	-- hand kick on the RightGrip weld (own gun only)
	if handK > 0 then
		if gun and grip and baseC0 and grip.Parent then
			handK = Recoil.handDecay(handK, dt, gun.handKick.T)
			local back, up = Recoil.handOffset(handK, gun.handKick)
			if handK > 0 then
				grip.C0 = baseC0 * CFrame.new(0, 0, back) * CFrame.Angles(math.rad(up), 0, 0)
			else
				grip.C0 = baseC0
			end
		else
			handK = 0
		end
	end

	-- the camera: recoil + shake + touch drag, only as the change since the last frame
	local dPitch, dYaw = 0, 0
	if not Recoil.idle(recoil) then
		dPitch, dYaw = Recoil.step(recoil, recoilStats, dt)
	end
	local now = os.clock()
	for i = #shakes, 1, -1 do
		local s = shakes[i]
		local p, y = Recoil.shakeOffset(now - s.t0, s.A)
		dPitch += p - s.lastP
		dYaw += y - s.lastY
		s.lastP, s.lastY = p, y
		if now - s.t0 >= Recoil.SHAKE_TIME then
			table.remove(shakes, i)
		end
	end
	local dragYaw, dragPitch = 0, 0
	if dragDX ~= 0 or dragDY ~= 0 then
		local k = TOUCH_DEG_PER_PX * userSensitivity()
		dragYaw = math.clamp(-dragDX * k, -MAX_DRAG_DEG, MAX_DRAG_DEG)
		dragPitch = math.clamp(-dragDY * k, -MAX_DRAG_DEG, MAX_DRAG_DEG)
		dragDX, dragDY = 0, 0
	end

	local cam = workspace.CurrentCamera
	if cam and (dPitch ~= 0 or dYaw ~= 0 or dragYaw ~= 0 or dragPitch ~= 0) then
		local cf = cam.CFrame
		if dragYaw ~= 0 then
			local pos = cf.Position
			cf = CFrame.new(pos) * CFrame.Angles(0, math.rad(dragYaw), 0) * (cf - pos) + pos
		end
		local pitch = dPitch + dragPitch
		-- never flip over the pole
		if (cf.LookVector.Y > 0.97 and pitch > 0) or (cf.LookVector.Y < -0.97 and pitch < 0) then
			pitch = 0
		end
		cam.CFrame = cf * CFrame.Angles(math.rad(pitch), math.rad(dYaw), 0)
	end

	-- auto-fire while the button is held
	if firing and gun and gun.auto then
		tryFire(false)
	end
end)

---------------------------------------------------------------------------- PC input

UserInputService.InputBegan:Connect(function(input, processed)
	if processed then
		return
	end
	if input.UserInputType == Enum.UserInputType.MouseButton1 then
		if tool and gun then
			firing = true
			tryFire(true)
		end
	elseif input.KeyCode == Enum.KeyCode.R and UserInputService:GetFocusedTextBox() == nil then
		requestReload()
	end
end)

UserInputService.InputEnded:Connect(function(input)
	if input.UserInputType == Enum.UserInputType.MouseButton1 then
		stopFiring()
	end
end)

UserInputService.WindowFocusReleased:Connect(stopFiring)

-- scroll wheel swaps guns (1-9 are the Roblox hotbar's own keys); binding it as a sink
-- keeps the wheel from zooming the camera while a gun is out
ContextActionService:BindActionAtPriority("GunScroll", function(_, state, input)
	if state == Enum.UserInputState.Change and tool and #GunCommon.carried() > 1 then
		cycleGun(if input.Position.Z > 0 then -1 else 1)
		return Enum.ContextActionResult.Sink
	end
	return Enum.ContextActionResult.Pass
end, false, Enum.ContextActionPriority.High.Value, Enum.UserInputType.MouseWheel)

---------------------------------------------------------------------------- phone buttons

if isTouch then
	-- Roblox's own hotbar is hidden on phones: SWAP replaces it
	task.spawn(function()
		for _ = 1, 20 do
			if pcall(function()
				StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.Backpack, false)
			end) then
				break
			end
			task.wait(0.5)
		end
	end)

	local gui = Instance.new("ScreenGui")
	gui.Name = "GunControls"
	gui.ResetOnSpawn = false
	gui.IgnoreGuiInset = true
	gui.DisplayOrder = 5
	gui.Parent = player:WaitForChild("PlayerGui")

	local root = Instance.new("Frame")
	root.Name = "Root"
	root.BackgroundTransparency = 1
	root.Size = UDim2.fromScale(1, 1)
	root.Parent = gui

	local FILL = Color3.fromRGB(28, 24, 22)
	local RING = Color3.fromRGB(255, 214, 150)
	local TEXT = Color3.fromRGB(240, 232, 214)
	local AMBER = Color3.fromRGB(255, 176, 60)

	local function makeButton(name: string, label: string, textSize: number, round: boolean)
		local b = Instance.new("TextButton")
		b.Name = name
		b.AutoButtonColor = false
		b.BackgroundColor3 = FILL
		b.BackgroundTransparency = 0.45
		b.Text = label
		b.TextColor3 = TEXT
		b.Font = Enum.Font.GothamBold
		b.TextSize = textSize
		b.Visible = false
		b.Parent = root
		local corner = Instance.new("UICorner")
		corner.CornerRadius = if round then UDim.new(1, 0) else UDim.new(0, 12)
		corner.Parent = b
		local stroke = Instance.new("UIStroke")
		stroke.Name = "Ring"
		stroke.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
		stroke.Color = RING
		stroke.Transparency = 0.2
		stroke.Thickness = 2
		stroke.Parent = b
		local scale = Instance.new("UIScale")
		scale.Parent = b
		return b, stroke, scale
	end

	local fireBtn, fireStroke, fireScale = makeButton("Fire", "FIRE", 15, true)
	local reloadBtn, reloadStroke, reloadScale = makeButton("Reload", "RELOAD", 12, true)
	local swapBtn, _, swapScale = makeButton("Swap", "SWAP", 11, false)

	local function place(btn: GuiButton, r: GunHud.Rect)
		btn.Position = UDim2.fromOffset(r.x, r.y)
		btn.Size = UDim2.fromOffset(r.w, r.h)
	end

	local lastLayoutKey = ""
	local function layout()
		local size = root.AbsoluteSize
		if size.X < 100 then
			return
		end
		local p = GunCommon.layout(size.X, size.Y, root.AbsolutePosition)
		local key = string.format("%d,%d,%d,%d,%d", size.X, size.Y, p.FIRE.x, p.FIRE.y, p.FIRE.w)
		if key == lastLayoutKey then
			return
		end
		lastLayoutKey = key
		place(fireBtn, p.FIRE)
		place(reloadBtn, p.RELOAD)
		place(swapBtn, p.SWAP)
	end
	root:GetPropertyChangedSignal("AbsoluteSize"):Connect(layout)
	task.spawn(function()
		while true do
			layout() -- the jump and RUN buttons can be rebuilt: follow them
			task.wait(1)
		end
	end)

	local function press(btn: GuiButton, scale: UIScale, down: boolean)
		scale.Scale = if down then 0.94 else 1
		btn.BackgroundColor3 = if down then RING else FILL
		btn.BackgroundTransparency = if down then 0.6 else 0.45
	end

	-- FIRE: the touch that begins on it owns that finger until it lifts
	local fireInput: InputObject? = nil
	fireBtn.InputBegan:Connect(function(input)
		if fireInput == nil and (input.UserInputType == Enum.UserInputType.Touch or input.UserInputType == Enum.UserInputType.MouseButton1) then
			fireInput = input
			press(fireBtn, fireScale, true)
			if tool and gun then
				firing = true
				tryFire(true)
			end
		end
	end)
	UserInputService.TouchMoved:Connect(function(touch)
		if touch == fireInput then
			dragDX += touch.Delta.X
			dragDY += touch.Delta.Y
		end
	end)
	UserInputService.InputEnded:Connect(function(input)
		if input == fireInput then
			fireInput = nil
			press(fireBtn, fireScale, false)
			stopFiring()
		end
	end)

	reloadBtn.Activated:Connect(requestReload)
	reloadBtn.InputBegan:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.Touch then
			press(reloadBtn, reloadScale, true)
		end
	end)
	reloadBtn.InputEnded:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.Touch then
			press(reloadBtn, reloadScale, false)
		end
	end)
	swapBtn.Activated:Connect(function()
		cycleGun(1)
	end)
	swapBtn.InputBegan:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.Touch then
			press(swapBtn, swapScale, true)
		end
	end)
	swapBtn.InputEnded:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.Touch then
			press(swapBtn, swapScale, false)
		end
	end)

	-- visibility, disabled looks and the amber RELOAD pulse on an empty magazine
	RunService.RenderStepped:Connect(function()
		local held = tool ~= nil and gun ~= nil
		fireBtn.Visible = held
		reloadBtn.Visible = held
		swapBtn.Visible = held and #GunCommon.carried() > 1
		if not held then
			if firing then
				stopFiring()
			end
			return
		end
		local state = GunHud.ammoState(gun, ammo.mag, ammo.reserve, ammo.reloading)
		fireBtn.BackgroundTransparency = if ammo.reloading then 0.85 else 0.45
		if fireInput then
			fireBtn.BackgroundTransparency = 0.6
		end
		local canReload = state == "empty" or (state == "low") or (state == "normal" and ammo.mag < gun.mag)
		reloadBtn.TextTransparency = if canReload then 0 else 0.4
		if state == "empty" then
			local pulse = 0.5 + 0.5 * math.sin(os.clock() * 2 * math.pi / 0.8)
			reloadStroke.Color = RING:Lerp(AMBER, pulse)
			reloadStroke.Transparency = 0.2
		else
			reloadStroke.Color = RING
			reloadStroke.Transparency = if canReload then 0.2 else 0.6
		end
		fireStroke.Transparency = if ammo.reloading then 0.6 else 0.2
	end)
end

print("[ZombieRuins] gun client ready")
