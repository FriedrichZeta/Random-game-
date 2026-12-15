-- Small helpers shared by the gun client scripts.

local GuiService = game:GetService("GuiService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Guns = require(Shared:WaitForChild("Guns"))
local GunHud = require(Shared:WaitForChild("Logic"):WaitForChild("GunHud"))
local SprintLogic = require(Shared.Logic:WaitForChild("SprintLogic"))

local player = Players.LocalPlayer

local GunCommon = {}

-- the gun Tool in the local player's hand (and its stats), or nil
function GunCommon.held(): (Tool?, any?)
	local character = player.Character
	if not character then
		return nil, nil
	end
	for _, child in character:GetChildren() do
		if child:IsA("Tool") then
			local id = child:GetAttribute("GunId")
			if type(id) == "string" and Guns[id] then
				return child, Guns[id]
			end
		end
	end
	return nil, nil
end

-- the gun Tools the player carries (in hand and in the backpack), in the gun order of
-- Guns.ORDER so SWAP cycles the same way every time
function GunCommon.carried(): { Tool }
	local list = {}
	local backpack = player:FindFirstChildOfClass("Backpack")
	local held = GunCommon.held()
	if held then
		table.insert(list, held)
	end
	if backpack then
		for _, child in backpack:GetChildren() do
			if child:IsA("Tool") and child:GetAttribute("GunId") then
				table.insert(list, child)
			end
		end
	end
	local rank = {}
	for i, id in Guns.ORDER do
		rank[id] = i
	end
	table.sort(list, function(a, b)
		return (rank[a:GetAttribute("GunId")] or 99) < (rank[b:GetAttribute("GunId")] or 99)
	end)
	return list
end

function GunCommon.safe(): GunHud.Safe
	local out = { left = 0, right = 0, top = 0, bottom = 0 }
	local ok, offsets = pcall(function()
		return GuiService:GetSafeZoneOffsets()
	end)
	if ok and type(offsets) == "table" then
		out.left = offsets.left or 0
		out.right = offsets.right or 0
		out.top = offsets.top or 0
		out.bottom = offsets.bottom or 0
	end
	return out
end

local function rectOf(obj: GuiObject): GunHud.Rect
	return { x = obj.AbsolutePosition.X, y = obj.AbsolutePosition.Y, w = obj.AbsoluteSize.X, h = obj.AbsoluteSize.Y }
end

-- The live jump button rectangle, or the estimate Sprint.client.luau falls back to.
function GunCommon.jumpRect(W: number, H: number, origin: Vector2): GunHud.Rect
	local pg = player:FindFirstChild("PlayerGui")
	local touchGui = pg and pg:FindFirstChild("TouchGui")
	local frame = touchGui and touchGui:FindFirstChild("TouchControlFrame")
	local jb = frame and frame:FindFirstChild("JumpButton")
	if jb and jb:IsA("GuiObject") and jb.AbsoluteSize.X > 0 then
		return GunHud.toLocal(rectOf(jb), origin.X, origin.Y)
	end
	if math.min(W, H) <= 500 then
		return { x = W - 95, y = H - 90, w = 70, h = 70 }
	end
	return { x = W - 170, y = H - 210, w = 120, h = 120 }
end

-- The RUN button rectangle: the live one made by Sprint.client.luau, else the same
-- formula Sprint uses from the jump button.
function GunCommon.runRect(J: GunHud.Rect, origin: Vector2): GunHud.Rect
	local pg = player:FindFirstChild("PlayerGui")
	local sprint = pg and pg:FindFirstChild("SprintGui")
	local root = sprint and sprint:FindFirstChild("Root")
	local run = root and root:FindFirstChild("Run")
	if run and run:IsA("GuiObject") and run.AbsoluteSize.X > 0 then
		return GunHud.toLocal(rectOf(run), origin.X, origin.Y)
	end
	local x, y, s = SprintLogic.runButtonRect(J.x, J.y, math.max(J.w, J.h))
	return { x = x, y = y, w = s, h = s }
end

-- The phone layout for a screen of W x H pixels: FIRE, RELOAD, SWAP, PANEL.
-- origin is the AbsolutePosition of the gui root being laid out: the live jump and RUN
-- rectangles (screen pixels, from guis with their own insets) are converted into its space.
function GunCommon.layout(W: number, H: number, origin: Vector2)
	local J = GunCommon.jumpRect(W, H, origin)
	local RUN = GunCommon.runRect(J, origin)
	return GunHud.place(W, H, GunCommon.safe(), J, RUN)
end

return GunCommon
