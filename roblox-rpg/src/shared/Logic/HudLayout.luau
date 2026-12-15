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

-- The skill buttons (and RUN) on a phone (skills note): `count` (3 by default) 64 x 64 spots, in Q, E, R, RUN
-- order. Each takes the first free
-- spot from a fixed list around ATTACK that keeps the grown hit areas apart, stays clear of the jump button,
-- the thumbstick side (x >= 40% of W), the screen edges and the top bar (T). Returns fewer only if nothing
-- fits.
function HudLayout.skills(
	W: number,
	H: number,
	safe: Safe,
	T: number,
	J: Rect,
	attack: Rect,
	dodge: Rect,
	potion: Rect,
	bars: Rect?,
	count: number?
): { Rect }
	local want = count or 3
	local s, g = 64, HudLayout.GAP
	local candidates = {
		{ x = attack.x - g - s, y = attack.y + attack.h - s }, -- left of ATTACK
		{ x = dodge.x, y = dodge.y - g - s }, -- above DODGE
		{ x = J.x + round((J.w - s) / 2), y = J.y - g - s }, -- above JUMP
		{ x = potion.x - g - s, y = potion.y }, -- left of POTION
		{ x = potion.x, y = potion.y - g - s }, -- above POTION
		{ x = attack.x - 2 * (g + s), y = attack.y + attack.h - s }, -- further left of ATTACK
		{ x = J.x + round((J.w - s) / 2), y = J.y - 2 * (g + s) }, -- two above JUMP
	}
	local taken = { attack, dodge, potion }
	if bars then
		table.insert(taken, bars)
	end
	local minX = math.floor(W * 0.4)
	local function fits(r: Rect): boolean
		if
			r.x < minX
			or r.x + s > W - safe.right - 8
			or r.y < math.max(safe.top, T) + 8
			or r.y + s > H - safe.bottom - 8
			or HudLayout.overlap(r, J)
		then
			return false
		end
		local gr = HudLayout.grow(r, HudLayout.HIT_GROW)
		for _, o in taken do
			if HudLayout.overlap(gr, HudLayout.grow(o, HudLayout.HIT_GROW)) then
				return false
			end
		end
		return true
	end
	local out: { Rect } = {}
	for _, c in candidates do
		if #out >= want then
			break
		end
		local r = { x = c.x, y = c.y, w = s, h = s }
		if fits(r) then
			table.insert(out, r)
			table.insert(taken, r)
		end
	end
	-- a small screen with a big jump button: take the free spot nearest ATTACK on an 8 px grid, and only as a
	-- last resort reach into the thumbstick side
	local cx, cy = attack.x + attack.w / 2, attack.y + attack.h / 2
	local relaxed = false
	while #out < want do
		local best: Rect? = nil
		local bestD = math.huge
		for y = math.max(safe.top, T) + 8, H - safe.bottom - 8 - s, 8 do
			for x = minX, W - safe.right - 8 - s, 8 do
				local r = { x = x, y = y, w = s, h = s }
				local d = (x + s / 2 - cx) ^ 2 + (y + s / 2 - cy) ^ 2
				if d < bestD and fits(r) then
					best, bestD = r, d
				end
			end
		end
		if not best then
			if relaxed then
				break
			end
			relaxed = true
			minX = safe.left + 8
			continue
		end
		table.insert(out, best :: Rect)
		table.insert(taken, best :: Rect)
	end
	return out
end

-- The PC hotbar (skills note): n slots of 64 x 64, 10 apart, centred at the bottom.
function HudLayout.hotbar(W: number, H: number, safe: Safe, n: number): { Rect }
	local s, gap = 64, 10
	local total = n * s + (n - 1) * gap
	local x0 = round((W - total) / 2)
	local y = H - safe.bottom - 20 - s
	local out = {}
	for i = 1, n do
		out[i] = { x = x0 + (i - 1) * (s + gap), y = y, w = s, h = s }
	end
	return out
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
		mana = { x = bx, y = y + 46, w = bw, h = 10 },
		exp = { x = bx, y = y + 60, w = bw, h = 10 },
		bottom = y + 70,
	}
end

-- The weapon button (weapons note): 128 x 64 under the bars, left-aligned with the level badge.
function HudLayout.weapon(bars: any): Rect
	return { x = bars.badge.x, y = bars.bottom + 10, w = 128, h = 64 }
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
