-- Pure HUD rules (no Roblox APIs; tested with Lune in tests/GunHud.spec.luau):
-- the phone button layout, the crosshair gap and the ammo panel state.
-- Notes: docs/superpowers/specs/2026-12-15-zombie-ruins-guns-look.md, section 6.
--
-- Rectangles are { x, y, w, h } in absolute screen pixels from the top-left corner.

local GunHud = {}

export type Rect = { x: number, y: number, w: number, h: number }
export type Safe = { left: number, right: number, top: number, bottom: number }

GunHud.GAP = 12
GunHud.MIN = 56 -- every touch target is at least this big
GunHud.SWAP_SIZE = 56
GunHud.PANEL_W = 148
GunHud.PANEL_H = 62

local function round(v: number): number
	return math.floor(v + 0.5)
end

local function rect(x: number, y: number, w: number, h: number): Rect
	return { x = x, y = y, w = w, h = h }
end

-- The FIRE, RELOAD, SWAP buttons and the ammo panel, from the jump button J and the RUN
-- button RUN (both rects, absolute pixels). The layout is a pure function of them:
-- FIRE sits 12 px left of RUN, RELOAD 12 px left of FIRE, SWAP 12 px above RELOAD, and
-- the panel 12 px above RUN at the right edge. Nothing sits above or beside J.
-- On a very short screen the sizes shrink (never below 56) until FIRE fits under the
-- top safe edge.
function GunHud.place(W: number, H: number, safe: Safe, J: Rect, RUN: Rect)
	local jw = math.max(J.w, J.h)
	local fs = math.clamp(round(jw * 1.08), 64, 96)
	local rs = math.clamp(round(jw * 0.86), 56, 72)
	local bottom = math.min(J.y + J.h + 3, H - safe.bottom - 8)
	while fs > GunHud.MIN and bottom - fs < safe.top + 8 do
		fs -= 1
		rs = math.max(GunHud.MIN, math.min(rs, fs))
	end
	local FIRE = rect(RUN.x - GunHud.GAP - fs, bottom - fs, fs, fs)
	local RELOAD = rect(FIRE.x - GunHud.GAP - rs, bottom - rs, rs, rs)
	local SWAP = rect(RELOAD.x + rs - GunHud.SWAP_SIZE, RELOAD.y - GunHud.GAP - GunHud.SWAP_SIZE, GunHud.SWAP_SIZE, GunHud.SWAP_SIZE)
	local PANEL = rect(
		W - safe.right - GunHud.GAP - GunHud.PANEL_W,
		RUN.y - GunHud.GAP - GunHud.PANEL_H,
		GunHud.PANEL_W,
		GunHud.PANEL_H
	)
	return { FIRE = FIRE, RELOAD = RELOAD, SWAP = SWAP, PANEL = PANEL }
end

-- A live rectangle read from another gui's AbsolutePosition is in screen pixels; this gui
-- positions things relative to its own top-left corner (origin = its AbsolutePosition).
-- Convert explicitly instead of assuming both share an origin (Sprint's gui is inset to
-- the safe area, ours is not).
function GunHud.toLocal(r: Rect, originX: number, originY: number): Rect
	return { x = r.x - originX, y = r.y - originY, w = r.w, h = r.h }
end

-- The panel on PC (no buttons): bottom right with 24 px margins.
function GunHud.pcPanel(W: number, H: number): Rect
	return rect(W - 24 - GunHud.PANEL_W, H - 24 - GunHud.PANEL_H, GunHud.PANEL_W, GunHud.PANEL_H)
end

-- Do two rects overlap (touching edges do not count)?
function GunHud.overlaps(a: Rect, b: Rect): boolean
	return a.x < b.x + b.w and b.x < a.x + a.w and a.y < b.y + b.h and b.y < a.y + a.h
end

-- The gap in pixels between two rects (0 if they overlap): the larger of the horizontal
-- and vertical separations.
function GunHud.separation(a: Rect, b: Rect): number
	local dx = math.max(b.x - (a.x + a.w), a.x - (b.x + b.w))
	local dy = math.max(b.y - (a.y + a.h), a.y - (b.y + b.h))
	return math.max(0, dx, dy)
end

---------------------------------------------------------------------------- crosshair

-- Distance from the centre to the inner end of each tick, from the live spread (degrees).
function GunHud.crosshairGap(spreadDeg: number): number
	return math.clamp(5 + 4 * spreadDeg, 5, 30)
end

---------------------------------------------------------------------------- ammo panel

-- The magazine count at or under which the number turns amber: a quarter of the magazine
-- rounded up (Rocket Launcher: only when it is 0).
function GunHud.lowThreshold(gun): number
	if gun.id == "rocket" then
		return 0
	end
	return math.ceil(gun.mag * 0.25)
end

-- "reloading" | "noammo" | "empty" | "low" | "normal", in the notes' order of priority.
function GunHud.ammoState(gun, mag: number, reserve: number, reloading: boolean): string
	if reloading then
		return "reloading"
	end
	if mag <= 0 then
		return if reserve <= 0 then "noammo" else "empty"
	end
	if mag <= GunHud.lowThreshold(gun) then
		return "low"
	end
	return "normal"
end

-- The text the magazine label shows for a state.
function GunHud.magText(state: string, mag: number): string
	if state == "empty" then
		return "EMPTY"
	elseif state == "noammo" then
		return "NO AMMO"
	end
	return tostring(mag)
end

-- Hit marker kinds: arm length px, seconds shown (notes 6.2).
GunHud.HIT = {
	body = { length = 10, time = 0.12 },
	head = { length = 14, time = 0.22 },
	kill = { length = 16, time = 0.30 },
}

return GunHud
