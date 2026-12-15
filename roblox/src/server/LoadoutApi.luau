-- Server-side loadout: which guns a player carries. Everything is decided here, never by
-- a client. The chest (Chest.server.luau) calls grant() where it decides the roll;
-- Loadout.server.luau calls onSpawn() for every character.
--
-- A gun is a Tool (built by GunModels) carrying the attributes
--   GunId    "pistol" .. "rocket"
--   Mag      rounds in the magazine   } read and written by the gun service (Task 3);
--   Reserve  spare rounds             } they stay on the Tool, so each gun keeps its own
-- Players carry at most GunLogic.MAX_GUNS (3) guns. Dying clears them all; the respawn
-- starts again with a Pistol.

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Guns = require(Shared.Guns)
local GunModels = require(Shared.GunModels)
local GunLogic = require(Shared.Logic.GunLogic)

local LoadoutApi = {}

local function isGun(inst: Instance): boolean
	return inst:IsA("Tool") and inst:GetAttribute("GunId") ~= nil
end

local function humanoidOf(player: Player): Humanoid?
	local character = player.Character
	return character and character:FindFirstChildOfClass("Humanoid")
end

-- Every gun the player carries (in hand first, then the backpack), and the one in hand.
local function carried(player: Player): ({ Tool }, Tool?)
	local list: { Tool } = {}
	local held: Tool? = nil
	local character = player.Character
	if character then
		for _, child in character:GetChildren() do
			if isGun(child) then
				held = child :: Tool
				table.insert(list, child :: Tool)
			end
		end
	end
	local backpack = player:FindFirstChildOfClass("Backpack")
	if backpack then
		for _, child in backpack:GetChildren() do
			if isGun(child) then
				table.insert(list, child :: Tool)
			end
		end
	end
	return list, held
end

-- A new gun with a full magazine and its full reserve.
local function newTool(gun): Tool
	local tool = GunModels.build(gun.id)
	local ammo = GunLogic.newAmmo(gun)
	tool:SetAttribute("Mag", ammo.mag)
	tool:SetAttribute("Reserve", ammo.reserve)
	return tool
end

-- Destroys every gun the player carries.
function LoadoutApi.clear(player: Player)
	local list = carried(player)
	for _, tool in list do
		tool:Destroy()
	end
end

-- Hands a gun (by its chest name) to a player. Returns "add" | "refill" | "replace",
-- or nil when it cannot be given (unknown name, dead or no character).
function LoadoutApi.grant(player: Player, weaponName: string): string?
	local gun = Guns.byName[weaponName]
	if not gun then
		warn("[ZombieRuins] unknown weapon " .. tostring(weaponName))
		return nil
	end
	local humanoid = humanoidOf(player)
	local backpack = player:FindFirstChildOfClass("Backpack")
	if not humanoid or humanoid.Health <= 0 or not backpack then
		return nil
	end

	local list, held = carried(player)
	local names = {}
	local byName: { [string]: Tool } = {}
	for _, tool in list do
		table.insert(names, tool.Name)
		byName[tool.Name] = tool
	end

	local plan = GunLogic.grantPlan(names, gun.name, if held then held.Name else nil)
	if plan.kind == "refill" then
		-- already carried: only the reserve is refilled, no second tool
		byName[gun.name]:SetAttribute("Reserve", gun.reserve)
	elseif plan.kind == "add" then
		newTool(gun).Parent = backpack
	else
		local old = byName[plan.replaced]
		local wasHeld = old == held
		old:Destroy()
		local tool = newTool(gun)
		tool.Parent = backpack
		if wasHeld then
			humanoid:EquipTool(tool)
		end
	end
	return plan.kind
end

-- A character spawned: start from nothing, give a Pistol and put it in hand.
function LoadoutApi.onSpawn(player: Player, character: Model)
	local backpack = player:WaitForChild("Backpack", 10)
	local humanoid = character:WaitForChild("Humanoid", 10) :: Humanoid?
	if not backpack or not humanoid or player.Character ~= character then
		return
	end
	LoadoutApi.clear(player)
	local pistol = newTool(Guns.pistol)
	pistol.Parent = backpack
	humanoid:EquipTool(pistol)

	humanoid.Died:Connect(function()
		LoadoutApi.clear(player)
	end)
end

function LoadoutApi.watch(player: Player)
	player.CharacterAdded:Connect(function(character)
		LoadoutApi.onSpawn(player, character)
	end)
	if player.Character then
		task.spawn(LoadoutApi.onSpawn, player, player.Character)
	end
end

return LoadoutApi
