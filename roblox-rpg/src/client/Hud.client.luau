--!strict
-- HUD and controls (look notes 6; skills note): bars (health, stamina, mana, EXP), touch ATTACK and DODGE
-- placed from the real jump button, the POTION button, the skill buttons (a hotbar on PC), the death screen,
-- the level-up banner and the hit vignette. PC: left mouse attacks, Q dodges, hold Shift to sprint, E, R and F
-- cast the skills (E talks to townsfolk in the town, where skills are off), G drinks a potion, T swaps to the next
-- owned weapon (also a WEAPON button under the bars). Phone: a RUN toggle.
local Players = game:GetService("Players")
local GuiService = game:GetService("GuiService")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local HudLayout = require(Shared.Logic.HudLayout)
local CombatLogic = require(Shared.Logic.CombatLogic)
local Progression = require(Shared.Logic.Progression)
local Skills = require(Shared.Logic.Skills)
local Weapons = require(Shared.Logic.Weapons)
local Actions = require(script.Parent:WaitForChild("Actions"))
local Audio = require(script.Parent:WaitForChild("Audio"))
local Remotes = ReplicatedStorage:WaitForChild("Remotes")

local player = Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui") :: PlayerGui

local function rgb(r: number, g: number, b: number): Color3
	return Color3.fromRGB(r, g, b)
end

local gui = Instance.new("ScreenGui")
gui.Name = "CombatHud"
gui.ResetOnSpawn = false
gui.IgnoreGuiInset = true
gui.ScreenInsets = Enum.ScreenInsets.None
gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
gui.Parent = playerGui

-- a probe for the device safe area
local probeGui = Instance.new("ScreenGui")
probeGui.Name = "SafeProbe"
probeGui.ResetOnSpawn = false
probeGui.IgnoreGuiInset = true
probeGui.ScreenInsets = Enum.ScreenInsets.DeviceSafeInsets
local probe = Instance.new("Frame")
probe.Size = UDim2.fromScale(1, 1)
probe.BackgroundTransparency = 1
probe.Parent = probeGui
probeGui.Parent = playerGui

local function frame(name: string, parent: Instance, color: Color3, transparency: number): Frame
	local f = Instance.new("Frame")
	f.Name = name
	f.BackgroundColor3 = color
	f.BackgroundTransparency = transparency
	f.BorderSizePixel = 0
	f.Parent = parent
	return f
end

local function label(parent: Instance, text: string, size: number, color: Color3, bold: boolean?): TextLabel
	local l = Instance.new("TextLabel")
	l.BackgroundTransparency = 1
	l.Size = UDim2.fromScale(1, 1)
	l.Text = text
	l.TextSize = size
	l.TextColor3 = color
	l.Font = if bold then Enum.Font.GothamBold else Enum.Font.GothamMedium
	l.TextStrokeTransparency = 0.6
	l.Parent = parent
	return l
end

local function corner(parent: Instance, radius: UDim)
	local c = Instance.new("UICorner")
	c.CornerRadius = radius
	c.Parent = parent
end

local function stroke(parent: Instance, color: Color3, thickness: number)
	local s = Instance.new("UIStroke")
	s.Color = color
	s.Thickness = thickness
	s.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
	s.Parent = parent
end

local function place(g: GuiObject, r: any)
	g.Position = UDim2.fromOffset(r.x, r.y)
	g.Size = UDim2.fromOffset(r.w, r.h)
end

---------------------------------------------------------------------------- bars (6.1)

local GOLD = rgb(252, 222, 120)
local BACK = rgb(30, 24, 22)

local badge = frame("Level", gui, rgb(36, 30, 28), 0)
corner(badge, UDim.new(0, 22))
stroke(badge, GOLD, 2)
local badgeText = label(badge, "L1", 20, GOLD, true)

local function bar(name: string, fill: Color3, textSize: number?)
	local back = frame(name, gui, BACK, 0.35)
	corner(back, UDim.new(0, 4))
	local ghost = frame("Ghost", back, rgb(255, 214, 190), 0)
	ghost.Size = UDim2.fromScale(1, 1)
	ghost.Visible = false
	corner(ghost, UDim.new(0, 4))
	local f = frame("Fill", back, fill, 0)
	f.Size = UDim2.fromScale(1, 1)
	corner(f, UDim.new(0, 4))
	local text = if textSize then label(back, "", textSize, Color3.new(1, 1, 1), true) else nil
	if text then
		text.ZIndex = 3
	end
	return { back = back, ghost = ghost, fill = f, text = text }
end

local health = bar("Health", rgb(196, 48, 44), 14)
health.ghost.Visible = true
local stamina = bar("Stamina", rgb(224, 178, 60), nil)
local manaBar = bar("Mana", rgb(70, 120, 235), nil)
local expBar = bar("Exp", rgb(96, 150, 230), 11)

---------------------------------------------------------------------------- buttons (6.2)

local touch = UserInputService.TouchEnabled
local attackBtn, dodgeBtn, dodgeRing

local function button(name: string, text: string, size: number, color: Color3): TextButton
	local b = Instance.new("TextButton")
	b.Name = name
	b.AutoButtonColor = false
	b.BackgroundColor3 = color
	b.BackgroundTransparency = 0.2
	b.Text = text
	b.TextSize = size
	b.Font = Enum.Font.GothamBold
	b.TextColor3 = Color3.new(1, 1, 1)
	b.Visible = touch
	corner(b, UDim.new(0.5, 0))
	stroke(b, rgb(250, 220, 200), 3)
	-- the invisible hit area is the button grown by 8 px on every side
	local pad = Instance.new("TextButton")
	pad.Name = "HitArea"
	pad.BackgroundTransparency = 1
	pad.Text = ""
	pad.Size = UDim2.new(1, 16, 1, 16)
	pad.Position = UDim2.fromOffset(-8, -8)
	pad.Parent = b
	b.Parent = gui
	return b
end

attackBtn = button("Attack", "ATTACK", 20, rgb(176, 40, 36))
dodgeBtn = button("Dodge", "DODGE", 18, rgb(46, 92, 150))
dodgeRing = frame("Regen", dodgeBtn, Color3.new(1, 1, 1), 1)
dodgeRing.Size = UDim2.fromScale(1, 1)
corner(dodgeRing, UDim.new(0.5, 0))
local ringStroke = Instance.new("UIStroke")
ringStroke.Color = rgb(224, 178, 60)
ringStroke.Thickness = 2
ringStroke.Transparency = 1
ringStroke.Parent = dodgeRing

local function press(b: TextButton, fn: () -> ())
	local function go()
		fn()
		local scale = b:FindFirstChildOfClass("UIScale") or Instance.new("UIScale")
		scale.Parent = b
		scale.Scale = 0.92
		task.delay(0.05, function()
			scale.Scale = 1
		end)
	end
	b.Activated:Connect(go)
	(b:FindFirstChild("HitArea") :: TextButton).Activated:Connect(go)
end
press(attackBtn, Actions.attack)
press(dodgeBtn, Actions.dodge)

-- the POTION button (town hub note); G on a keyboard, and the hotbar's fourth slot on PC
local potionBtn = button("Potion", "POTION", 13, rgb(150, 40, 60))
potionBtn.Visible = true
if not touch then
	(potionBtn:FindFirstChildOfClass("UICorner") :: UICorner).CornerRadius = UDim.new(0, 12) -- a hotbar slot
end
local function drink()
	Remotes:WaitForChild("Drink"):FireServer()
end
press(potionBtn, drink)
local function showPotions()
	local n = (player:GetAttribute("Potions") :: number?) or 0
	potionBtn.Text = (if touch then "POTION\n" else "[G] POTION\n") .. tostring(n)
	potionBtn.BackgroundTransparency = if n > 0 then 0.2 else 0.6
end
player:GetAttributeChangedSignal("Potions"):Connect(showPotions)
showPotions()

-- the WEAPON button (weapons note): equips the next owned weapon; T on a keyboard. Hidden with one weapon.
local weaponBtn = button("Weapon", "", 15, rgb(84, 70, 56));
(weaponBtn:FindFirstChildOfClass("UICorner") :: UICorner).CornerRadius = UDim.new(0, 12)
local function swapWeapon()
	if Actions.equip(Actions.nextWeapon()) then
		Audio.play("ui_click")
	end
end
press(weaponBtn, swapWeapon)
local function showWeapon()
	local w = Weapons.LIST[Actions.weapon()]
	local owned = 0
	for _ in Weapons.decode(player:GetAttribute("OwnedWeapons")) do
		owned += 1
	end
	weaponBtn.Visible = owned > 1
	weaponBtn.Text = (if touch then "" else "[T] ") .. w.name .. "\nswap"
end
player:GetAttributeChangedSignal("OwnedWeapons"):Connect(showWeapon)
player:GetAttributeChangedSignal("EquippedWeapon"):Connect(showWeapon)
showWeapon()

---------------------------------------------------------------------------- skills (skills note)

type Slot = { id: string, skill: Skills.Skill, btn: TextButton, shade: Frame, count: TextLabel }
local slots: { Slot } = {}
for i, id in Actions.loadout() do
	local s = Skills.LIST[id]
	local b = Instance.new("TextButton")
	b.Name = "Skill" .. i
	b.AutoButtonColor = false
	b.BackgroundColor3 = rgb(40, 34, 52)
	b.BackgroundTransparency = 0.15
	b.Text = ""
	corner(b, UDim.new(0, 12))
	stroke(b, rgb(160, 190, 255), 2)
	local name = label(b, s.name, 11, Color3.new(1, 1, 1), true)
	name.TextWrapped = true
	name.Size = UDim2.new(1, -6, 0, 28)
	name.Position = UDim2.fromOffset(3, 16)
	name.ZIndex = 2
	local key = label(b, Skills.KEYS[i], 13, GOLD, true)
	key.Size = UDim2.fromOffset(18, 16)
	key.Position = UDim2.fromOffset(4, 2)
	key.TextXAlignment = Enum.TextXAlignment.Left
	key.Visible = not touch
	key.ZIndex = 2
	local cost = label(b, tostring(s.mana), 11, rgb(150, 190, 255), true)
	cost.Size = UDim2.new(1, -6, 0, 14)
	cost.Position = UDim2.new(0, 3, 1, -16)
	cost.TextXAlignment = Enum.TextXAlignment.Right
	cost.ZIndex = 2
	local shade = frame("Cooldown", b, Color3.new(0, 0, 0), 0.35)
	shade.AnchorPoint = Vector2.new(0, 1)
	shade.Position = UDim2.fromScale(0, 1)
	shade.Size = UDim2.fromScale(1, 0)
	shade.ZIndex = 3
	corner(shade, UDim.new(0, 12))
	local count = label(b, "", 22, Color3.new(1, 1, 1), true)
	count.ZIndex = 4
	-- the invisible hit area is the button grown by 8 px on every side (touch)
	local pad = Instance.new("TextButton")
	pad.Name = "HitArea"
	pad.BackgroundTransparency = 1
	pad.Text = ""
	pad.Size = UDim2.new(1, 16, 1, 16)
	pad.Position = UDim2.fromOffset(-8, -8)
	pad.ZIndex = 5
	pad.Parent = b
	b.Parent = gui
	press(b, function()
		Actions.skill(id)
	end)
	slots[i] = { id = id, skill = s, btn = b, shade = shade, count = count }
end

-- RUN (phone only): a toggle for sprinting
local runBtn = button("Run", "RUN", 16, rgb(60, 110, 70))
runBtn.Size = UDim2.fromOffset(64, 64)
press(runBtn, Actions.toggleSprint)

local function safeArea()
	local W, H = gui.AbsoluteSize.X, gui.AbsoluteSize.Y
	local p, s = probe.AbsolutePosition, probe.AbsoluteSize
	return W, H, { left = p.X, top = p.Y, right = W - (p.X + s.X), bottom = H - (p.Y + s.Y) }
end

local function jumpRect(W: number, H: number)
	local tg = playerGui:FindFirstChild("TouchGui") :: ScreenGui?
	local jump = tg and tg:FindFirstChild("JumpButton", true) :: GuiObject?
	if jump and jump.AbsoluteSize.X > 0 then
		local inset = if (tg :: ScreenGui).IgnoreGuiInset then 0 else GuiService:GetGuiInset().Y
		return {
			x = math.floor(jump.AbsolutePosition.X + 0.5),
			y = math.floor(jump.AbsolutePosition.Y + inset + 0.5),
			w = math.floor(jump.AbsoluteSize.X + 0.5),
			h = math.floor(jump.AbsoluteSize.Y + 0.5),
		}
	end
	return HudLayout.defaultJump(W, H)
end

local barsBottom = 102
local function layout()
	local W, H, safe = safeArea()
	local T = GuiService:GetGuiInset().Y
	local b = HudLayout.bars(W, safe, T)
	place(badge, b.badge)
	place(health.back, b.health)
	place(stamina.back, b.stamina)
	place(manaBar.back, b.mana)
	place(expBar.back, b.exp)
	barsBottom = b.bottom
	place(weaponBtn, HudLayout.weapon(b))
	if touch then
		local a, d = HudLayout.place(W, H, safe, jumpRect(W, H))
		place(attackBtn, a)
		place(dodgeBtn, d)
		local p = HudLayout.potion(a, d)
		place(potionBtn, p)
		local J = jumpRect(W, H)
		local barsRect = { x = 0, y = 0, w = b.health.x + b.health.w, h = b.bottom }
		local spots = HudLayout.skills(W, H, safe, T, J, a, d, p, barsRect, #slots + 1)
		for i, slot in slots do
			local r = spots[i]
			slot.btn.Visible = r ~= nil
			if r then
				place(slot.btn, r)
			end
		end
		local run = spots[#slots + 1]
		runBtn.Visible = run ~= nil
		if run then
			place(runBtn, run)
		end
	else
		local bar4 = HudLayout.hotbar(W, H, safe, #slots + 1)
		for i, slot in slots do
			place(slot.btn, bar4[i])
		end
		place(potionBtn, bar4[#slots + 1])
	end
end
gui:GetPropertyChangedSignal("AbsoluteSize"):Connect(layout)
task.spawn(function()
	-- the touch gui arrives a moment after start
	for _ = 1, 10 do
		layout()
		task.wait(1)
	end
end)

---------------------------------------------------------------------------- keys

UserInputService.InputBegan:Connect(function(input, processed)
	if processed then
		return
	end
	local k = input.KeyCode
	if input.UserInputType == Enum.UserInputType.MouseButton1 then
		Actions.attack()
	elseif k == Enum.KeyCode.Q then
		Actions.dodge()
	elseif k == Enum.KeyCode.LeftShift or k == Enum.KeyCode.RightShift then
		Actions.setSprint(true)
	elseif k == Enum.KeyCode.G then
		drink()
	elseif k == Enum.KeyCode.T then
		swapWeapon()
	else
		for i, key in Skills.KEYS do
			local slot = slots[i]
			if slot and k == (Enum.KeyCode :: any)[key] then
				Actions.skill(slot.id) -- does nothing in the town, so E there only talks
			end
		end
	end
end)

UserInputService.InputEnded:Connect(function(input)
	if input.KeyCode == Enum.KeyCode.LeftShift or input.KeyCode == Enum.KeyCode.RightShift then
		Actions.setSprint(false) -- also when the game took the key, so a sprint never sticks
	end
end)

---------------------------------------------------------------------------- overlays (6.3)

local death = frame("Death", gui, rgb(20, 10, 10), 1)
death.Size = UDim2.fromScale(1, 1)
death.Visible = false
death.ZIndex = 20
local diedText = label(death, "YOU DIED", 56, rgb(200, 40, 36), true)
diedText.Size = UDim2.new(1, 0, 0, 70)
diedText.Position = UDim2.fromScale(0, 0.38)
diedText.AnchorPoint = Vector2.new(0, 0.5)
diedText.ZIndex = 21
local countText = label(death, "", 28, rgb(240, 228, 200), false)
countText.Size = UDim2.new(1, 0, 0, 40)
countText.Position = UDim2.new(0, 0, 0.38, 50)
countText.ZIndex = 21

local banner = frame("LevelUp", gui, rgb(36, 30, 28), 0.15)
banner.Size = UDim2.fromOffset(320, 56)
banner.Visible = false
banner.ZIndex = 15
corner(banner, UDim.new(0, 28))
stroke(banner, GOLD, 2)
local bannerTitle = label(banner, "", 26, GOLD, true)
bannerTitle.Size = UDim2.new(1, 0, 0, 32)
bannerTitle.ZIndex = 16
local bannerSub = label(banner, "", 16, rgb(240, 228, 200), false)
bannerSub.Size = UDim2.new(1, 0, 0, 20)
bannerSub.Position = UDim2.fromOffset(0, 32)
bannerSub.ZIndex = 16

local vignette = frame("Vignette", gui, rgb(200, 20, 20), 1)
vignette.Size = UDim2.fromScale(1, 1)
vignette.ZIndex = 10
local vStroke = Instance.new("UIStroke")
vStroke.Color = rgb(200, 20, 20)
vStroke.Thickness = 60
vStroke.Transparency = 1
vStroke.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
vStroke.Parent = vignette
vignette.BackgroundTransparency = 1

local function tween(obj: Instance, time: number, props: { [string]: any }, style: Enum.EasingStyle?)
	TweenService:Create(obj, TweenInfo.new(time, style or Enum.EasingStyle.Quad, Enum.EasingDirection.Out), props):Play()
end

local function showDeath()
	death.Visible = true
	death.BackgroundTransparency = 1
	diedText.TextTransparency = 1
	countText.TextTransparency = 1
	tween(death, 0.6, { BackgroundTransparency = 0.35 })
	tween(diedText, 0.6, { TextTransparency = 0 })
	tween(countText, 0.6, { TextTransparency = 0 })
	task.spawn(function()
		for n = Players.RespawnTime, 1, -1 do
			countText.Text = "Respawning in " .. n
			task.wait(1)
		end
		tween(death, 0.4, { BackgroundTransparency = 1 })
		tween(diedText, 0.4, { TextTransparency = 1 })
		tween(countText, 0.4, { TextTransparency = 1 })
		task.wait(0.4)
		death.Visible = false
	end)
end

local function onCharacter(char: Model)
	local hum = char:WaitForChild("Humanoid") :: Humanoid
	hum.Died:Connect(showDeath)
end
player.CharacterAdded:Connect(onCharacter)
if player.Character then
	task.spawn(onCharacter, player.Character)
end

Remotes.LevelUp.OnClientEvent:Connect(function(userId: number, level: number)
	if userId ~= player.UserId then
		return
	end
	local W, H = gui.AbsoluteSize.X, gui.AbsoluteSize.Y
	local r = HudLayout.banner(W, H, barsBottom)
	bannerTitle.Text = "LEVEL " .. level
	bannerSub.Text = string.format("+%d max health, +%d%% damage", 12, 8)
	banner.Position = UDim2.fromOffset(r.x, r.y - 24)
	banner.BackgroundTransparency = 0.15
	bannerTitle.TextTransparency = 0
	bannerSub.TextTransparency = 0
	banner.Visible = true
	tween(banner, 0.30, { Position = UDim2.fromOffset(r.x, r.y) })
	task.delay(2.3, function()
		tween(banner, 0.4, { BackgroundTransparency = 1 })
		tween(bannerTitle, 0.4, { TextTransparency = 1 })
		tween(bannerSub, 0.4, { TextTransparency = 1 })
		task.wait(0.4)
		banner.Visible = false
	end)
end)

Remotes.HitFx.OnClientEvent:Connect(function(_pos, _amount, _hit, _attacker, victim: number)
	if victim == player.UserId then
		vStroke.Transparency = 0.55
		tween(vStroke, 0.25, { Transparency = 1 })
	end
end)

---------------------------------------------------------------------------- per frame

local shownHealth = 1
local ghostHealth = 1
RunService.RenderStepped:Connect(function(dt)
	local char = player.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	if hum then
		local f = math.clamp(hum.Health / math.max(1, hum.MaxHealth), 0, 1)
		shownHealth = f
		ghostHealth = if ghostHealth < f then f else ghostHealth - math.max(dt / 0.4 * (ghostHealth - f), dt * 0.05)
		ghostHealth = math.max(ghostHealth, f)
		health.fill.Size = UDim2.fromScale(shownHealth, 1)
		health.ghost.Size = UDim2.fromScale(ghostHealth, 1)
		;(health.text :: TextLabel).Text = string.format("%d / %d", math.ceil(hum.Health), hum.MaxHealth)
	end

	local st = Actions.stamina()
	stamina.fill.Size = UDim2.fromScale(st / CombatLogic.STAMINA_MAX, 1)
	local spend = char and char:GetAttribute("StaminaSpend") :: number?
	local t = workspace:GetServerTimeNow()
	local delaying = spend ~= nil and spend > 0 and t - spend < CombatLogic.DODGE.regenDelay
	if t - Actions.dodgeRejectedAt < 0.25 then
		stamina.fill.BackgroundColor3 = rgb(255, 90, 60)
	elseif delaying then
		stamina.fill.BackgroundColor3 = rgb(150, 120, 40)
	else
		stamina.fill.BackgroundColor3 = rgb(224, 178, 60)
	end
	if touch then
		local low = st < CombatLogic.DODGE.cost
		dodgeBtn.BackgroundTransparency = if low then 0.6 else 0.2
		ringStroke.Transparency = if low then 0.2 else 1
		ringStroke.Color = rgb(224, 178, 60):Lerp(Color3.new(1, 1, 1), st / CombatLogic.DODGE.cost)
	end

	if touch then
		local on = Actions.sprintWanted()
		runBtn.BackgroundTransparency = if on then 0 else 0.45
		runBtn.Text = if Actions.sprinting() then "RUN\nON" elseif on then "RUN\n..." else "RUN"
	end

	local mana = Actions.mana()
	manaBar.fill.Size = UDim2.fromScale(math.clamp(mana / Skills.MANA.max, 0, 1), 1)
	local rejected = t - Actions.skillRejectedAt < 0.25
	for _, slot in slots do
		local left = Actions.cooldownLeft(slot.id)
		slot.shade.Size = UDim2.fromScale(1, math.clamp(left / slot.skill.cooldown, 0, 1))
		slot.count.Text = if left > 0 then tostring(math.ceil(left)) else ""
		local short = mana < slot.skill.mana
		slot.btn.BackgroundTransparency = if short then 0.55 else 0.15
		local s = slot.btn:FindFirstChildOfClass("UIStroke")
		if s then
			s.Color = if rejected and Actions.skillRejectedId == slot.id
				then rgb(255, 90, 60)
				elseif short then rgb(90, 100, 140)
				else rgb(160, 190, 255)
		end
	end

	local level = (player:GetAttribute("Level") :: number?) or 1
	local into = (player:GetAttribute("ExpInto") :: number?) or 0
	local need = (player:GetAttribute("ExpNeed") :: number?) or 0
	badgeText.Text = "L" .. level
	if need > 0 then
		expBar.fill.Size = UDim2.fromScale(into / need, 1)
		;(expBar.text :: TextLabel).Text = string.format("EXP %d / %d", into, need)
	else
		expBar.fill.Size = UDim2.fromScale(1, 1)
		;(expBar.text :: TextLabel).Text = "MAX LEVEL " .. Progression.MAX_LEVEL
	end
end)
