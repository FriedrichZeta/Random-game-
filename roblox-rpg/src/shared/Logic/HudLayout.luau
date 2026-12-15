--!strict
-- Pixel layout of the HUD (look notes 6.1 to 6.3). Pure; rectangles are {x, y, w, h} from the top-left.

local HudLayout = {}

HudLayout.GAP = 16
HudLayout.HIT_GROW = 8

local function round(v: number): number
	return math.floor(v + 0.5)
end

export type Rect = { x: number, y: number, w: number, h: number }
export type Safe = { left: number, right: number, top: number, bottom: number }

-- ATTACK and DODGE buttons from the real jump button J (6.2).
function HudLayout.place(_W: number, H: number, safe: Safe, J: Rect): (Rect, Rect)
	local jw = math.max(J.w, J.h)
	local a = math.clamp(round(jw * 1.15), 72, 104)
	local d = math.clamp(round(jw * 0.85), 64, 80)
	local bottom = math.min(J.y + J.h + 3, H - safe.bottom - 8)
	while a > 72 and bottom - a - HudLayout.GAP - d < safe.top + 8 do
		a -= 1
	end
	local attack = { x = J.x - HudLayout.GAP - a, y = bottom - a, w = a, h = a }
	local dodge = { x = attack.x + a - d, y = attack.y - HudLayout.GAP - d, w = d, h = d }
	return attack, dodge
end

-- The POTION button (town hub note): 64 x 64, level with DODGE and to its left.
function HudLayout.potion(attack: Rect, dodge: Rect): Rect
	local s = 64
	local _ = attack
	return { x = dodge.x - HudLayout.GAP - s, y = dodge.y + dodge.h - s, w = s, h = s }
end

-- Fallback jump button when the touch gui has none yet (Roblox's own sizing rule).
function HudLayout.defaultJump(W: number, H: number): Rect
	local small = math.min(W, H) <= 500
	local size = if small then 70 else 120
	return {
		x = W - (if small then 95 else 170),
		y = H - (if small then 90 else 210),
		w = size,
		h = size,
	}
end

-- Bars (6.1). T is the top inset.
function HudLayout.bars(W: number, safe: Safe, T: number)
	local bw = math.clamp(round(W * 0.30), 200, 360)
	local x0 = safe.left + 16
	local bx = x0 + 44 + 8
	local y = T + 8
	return {
		badge = { x = x0, y = y, w = 44, h = 44 },
		health = { x = bx, y = y, w = bw, h = 22 },
		stamina = { x = bx, y = y + 28, w = bw, h = 14 },
		exp = { x = bx, y = y + 48, w = bw, h = 10 },
		bottom = y + 58,
	}
end

-- Level-up banner (6.3): centred, 320 x 56.
function HudLayout.banner(W: number, H: number, barsBottom: number): Rect
	return { x = round((W - 320) / 2), y = math.max(barsBottom + 12, round(H * 0.30)), w = 320, h = 56 }
end

function HudLayout.grow(r: Rect, g: number): Rect
	return { x = r.x - g, y = r.y - g, w = r.w + 2 * g, h = r.h + 2 * g }
end

function HudLayout.overlap(a: Rect, b: Rect): boolean
	return a.x < b.x + b.w and b.x < a.x + a.w and a.y < b.y + b.h and b.y < a.y + a.h
end

return HudLayout
