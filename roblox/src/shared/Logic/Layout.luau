--!strict
-- Pure phone layout (look notes 7.1-7.4, plan Task 8). No Roblox globals, requires
-- nothing. Screen pixels, (0, 0) at the physical top-left (the HUD ScreenGui has
-- IgnoreGuiInset and ScreenInsets None). Every box is { x, y, w, h } with (x, y) its
-- top-left corner.
--
--   Layout.buttons(W, H, ins?) -> { Shoot, Reload, Car, Interact, Gun = box }
--   Layout.keepOut(W, H, ins?) -> { thumb, jump, corner = box }  Roblox's own controls
--   Layout.hud(W, H, ins?)     -> { coins, coinDelta, stars = { box x5 }, arrow,
--                                   distance, message, crosshair = box }
--   Layout.fit(W, H, ins, jump?) -> ins  more right inset until no button covers a
--                                   jump button seen on screen (box, or nil)
--   Layout.commas(n)           -> "12,345"
--
-- `ins` = { left, right }: the device's safe-area side insets in px (a notch or
-- punch-hole; 0 on most phones). Roblox draws its thumbstick, jump button and top bar
-- inside the safe area, so they move in by the inset: the right-hand buttons, the
-- jump keep-out and the coins move left by `right`; the thumbstick keep-out, the
-- menu corner and the messages move right by `left`. The formulas below are for no
-- inset (W is then the full width).
--
-- Buttons (look notes 7.3), S(k) = max(64, round(k x H)):
--   Shoot    S(0.17) at (W - max(0.42H, 160), H - 0.22H)
--   Reload   S(0.11) at (W - max(0.42H, 160), H - 0.47H)
--   Car      S(0.11) at (W - 0.13H,           H - 0.47H)
--   Interact S(0.13) at (W - max(0.66H, 250), H - 0.22H)
--   Gun      S(0.11) at (W - max(0.66H, 250), H - 0.47H)  switch pistol / rifle; above
--            Interact, in line with Reload (not in the look notes: added in Task 8)
--
-- HUD deviations from look notes 7.4, all so nothing overlaps on an 800 x 360 phone:
-- * minimum sizes so text stays readable (coins panel 34 px tall, stars 20 px,
--   arrow 32 px, distance 16 px);
-- * the coin change floats left of the coins panel, not under it (the stars are
--   under it);
-- * messages sit top-left under Roblox's menu corner, not at (0.5W, 0.24H), where
--   they covered the job arrow (and the crosshair on small screens).

local Layout = {}

export type Box = { x: number, y: number, w: number, h: number }

local function round(v: number): number
	return math.floor(v + 0.5)
end

local function S(k: number, H: number): number
	return math.max(64, round(k * H))
end

export type Insets = { left: number, right: number }

local NONE: Insets = { left = 0, right = 0 }

local function square(cx: number, cy: number, s: number): Box
	return { x = cx - s / 2, y = cy - s / 2, w = s, h = s }
end

function Layout.buttons(W: number, H: number, ins: Insets?): { [string]: Box }
	local R = W - (ins or NONE).right -- the safe area's right edge
	local inner = R - math.max(0.42 * H, 160) -- Shoot / Reload column
	local outer = R - math.max(0.66 * H, 250) -- Interact / Gun column
	local low, high = H - 0.22 * H, H - 0.47 * H
	return {
		Shoot = square(inner, low, S(0.17, H)),
		Reload = square(inner, high, S(0.11, H)),
		Car = square(R - 0.13 * H, high, S(0.11, H)),
		Interact = square(outer, low, S(0.13, H)),
		Gun = square(outer, high, S(0.11, H)),
	}
end

function Layout.keepOut(W: number, H: number, ins: Insets?): { thumb: Box, jump: Box, corner: Box }
	local i = ins or NONE
	local jw, jh = math.max(0.3 * H, 115), math.max(0.32 * H, 115)
	return {
		thumb = { x = 0, y = 0.5 * H, w = 0.4 * W + i.left, h = 0.5 * H },
		jump = { x = W - i.right - jw, y = H - jh, w = jw, h = jh },
		corner = { x = 0, y = 0, w = 0.35 * W + i.left, h = 0.1 * H }, -- menu and chat icons
	}
end

local function overlaps(a: Box, b: Box, gap: number): boolean
	return a.x < b.x + b.w + gap and b.x < a.x + a.w + gap and a.y < b.y + b.h + gap and b.y < a.y + a.h + gap
end

-- More right inset (4 px at a time, at most 160) until no button comes within 6 px
-- of `jump`, Roblox's real jump button as seen on screen. Unchanged when it is nil
-- or already clear.
function Layout.fit(W: number, H: number, ins: Insets, jump: Box?): Insets
	if not jump then
		return ins
	end
	local right = ins.right
	for _ = 0, 40 do
		local clear = true
		for _, b in Layout.buttons(W, H, { left = ins.left, right = right }) do
			if overlaps(b, jump, 6) then
				clear = false
				break
			end
		end
		if clear then
			return { left = ins.left, right = right }
		end
		right += 4
	end
	return { left = ins.left, right = right }
end

export type Hud = {
	coins: Box,
	coinDelta: Box,
	stars: { Box },
	arrow: Box,
	distance: Box,
	message: Box,
	crosshair: Box,
}

function Layout.hud(W: number, H: number, ins: Insets?): Hud
	local inset = ins or NONE
	-- coins panel, top right
	local right = W - inset.right - 0.04 * W
	local ch = math.max(34, round(0.085 * H))
	local cw = math.max(round(0.30 * H), round(ch * 0.30 / 0.085))
	local top = math.max(64, round(0.09 * H))
	local coins = { x = right - cw, y = top, w = cw, h = ch }

	-- the "+145" that floats up beside it
	local dw = math.max(80, round(0.6 * cw))
	local coinDelta = { x = coins.x - 8 - dw, y = top, w = dw, h = ch }

	-- five wanted stars, right-aligned 8 px under the coins
	local ss = math.max(20, round(0.06 * H))
	local stars: { Box } = {}
	local sy = top + ch + 8
	for i = 1, 5 do
		local fromRight = 5 - i
		stars[i] = { x = right - (fromRight + 1) * ss - fromRight * 6, y = sy, w = ss, h = ss }
	end

	-- job arrow and distance, top centre
	local a = math.max(32, round(0.09 * H))
	local d = math.max(16, round(0.035 * H))
	local atop = math.max(72, round(0.11 * H))
	local arrow = { x = 0.5 * W - a / 2, y = atop, w = a, h = a }
	local distance = { x = 0.5 * W - 4 * d, y = atop + a + 4, w = 8 * d, h = d }

	-- messages, top left under Roblox's menu corner
	local mx = inset.left + math.max(16, round(0.02 * W))
	local message = {
		x = mx,
		y = math.max(72, round(0.12 * H)),
		w = round(0.38 * W) - mx,
		h = math.max(76, round(0.2 * H)),
	}

	return {
		coins = coins,
		coinDelta = coinDelta,
		stars = stars,
		arrow = arrow,
		distance = distance,
		message = message,
		crosshair = { x = 0.5 * W - 20, y = 0.5 * H - 20, w = 40, h = 40 },
	}
end

-- 12345 -> "12,345" (rounded to a whole number)
function Layout.commas(n: number): string
	local neg = n < 0
	local s = tostring(math.floor(math.abs(n) + 0.5))
	local out = s:reverse():gsub("(%d%d%d)", "%1,"):reverse()
	if out:sub(1, 1) == "," then
		out = out:sub(2)
	end
	return (if neg then "-" else "") .. out
end

return Layout
