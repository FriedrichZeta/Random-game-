--!strict
-- Pure phone button layout (look notes 7.3). No Roblox globals, requires nothing.
-- Screen pixels, (0, 0) at the physical top-left (HUD has IgnoreGuiInset and
-- ScreenInsets None). Returns the button's centre and its square size.
--
-- Slots: 1 Shoot, 2 Reload, 3 Car, 4 Interact.

local TouchLayout = {}

TouchLayout.SHOOT = 1
TouchLayout.RELOAD = 2
TouchLayout.CAR = 3
TouchLayout.INTERACT = 4

-- S(k) = max(64, round(k x H))
local function S(k: number, H: number): number
	return math.max(64, math.floor(k * H + 0.5))
end

function TouchLayout.slot(slot: number, W: number, H: number): (number, number, number)
	if slot == 1 then
		return W - math.max(0.42 * H, 160), H - 0.22 * H, S(0.17, H)
	elseif slot == 2 then
		return W - math.max(0.42 * H, 160), H - 0.47 * H, S(0.11, H)
	elseif slot == 3 then
		return W - 0.13 * H, H - 0.47 * H, S(0.11, H)
	elseif slot == 4 then
		return W - math.max(0.66 * H, 250), H - 0.22 * H, S(0.13, H)
	end
	error("unknown touch slot " .. tostring(slot))
end

return TouchLayout
