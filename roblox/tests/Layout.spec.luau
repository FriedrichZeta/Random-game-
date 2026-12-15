--!strict
-- Phone layout (look notes 7.1-7.4, plan Task 8): the touch buttons and the HUD on
-- the five screens from the look notes, against the thumbstick, the jump button,
-- Roblox's top bar and each other.
local Layout = require("../src/shared/Logic/Layout")

type Box = { x: number, y: number, w: number, h: number }

local SCREENS = {
	{ 1600, 720 },
	{ 800, 360 },
	{ 1334, 750 },
	{ 2400, 1080 },
	{ 1024, 768 },
}
local BUTTONS = { "Shoot", "Reload", "Car", "Interact", "Gun" }
local MIN_GAP = 8 -- px between two buttons (a thumb is wide)

local function overlap(a: Box, b: Box, gap: number?): boolean
	local g = gap or 0
	return a.x < b.x + b.w + g and b.x < a.x + a.w + g and a.y < b.y + b.h + g and b.y < a.y + a.h + g
end

-- distance from point (px, py) to the nearest point of box b (0 inside)
local function distToBox(px: number, py: number, b: Box): number
	local dx = math.max(b.x - px, 0, px - (b.x + b.w))
	local dy = math.max(b.y - py, 0, py - (b.y + b.h))
	return math.sqrt(dx * dx + dy * dy)
end

local function inside(b: Box, W: number, H: number): boolean
	return b.x >= 0 and b.y >= 0 and b.x + b.w <= W and b.y + b.h <= H
end

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	describe("Layout.buttons on 1600 x 720 (look notes 7.3 boxes)", function()
		local b = Layout.buttons(1600, 720)
		local function centre(name: string): (number, number, number)
			local box = b[name]
			return box.x + box.w / 2, box.y + box.h / 2, box.w
		end
		it("Shoot is 122 px centred at (1298, 562)", function()
			local cx, cy, s = centre("Shoot")
			expect(s).toBe(122)
			expect(cx).toBeNear(1298, 0.5)
			expect(cy).toBeNear(562, 0.5)
		end)
		it("Reload is 79 px centred at (1298, 382)", function()
			local cx, cy, s = centre("Reload")
			expect(s).toBe(79)
			expect(cx).toBeNear(1298, 0.5)
			expect(cy).toBeNear(382, 0.5)
		end)
		it("Car is 79 px centred at (1506, 382)", function()
			local cx, cy, s = centre("Car")
			expect(s).toBe(79)
			expect(cx).toBeNear(1506, 0.5)
			expect(cy).toBeNear(382, 0.5)
		end)
		it("Interact is 94 px centred at (1125, 562)", function()
			local cx, cy, s = centre("Interact")
			expect(s).toBe(94)
			expect(cx).toBeNear(1125, 0.5)
			expect(cy).toBeNear(562, 0.5)
		end)
		it("Gun sits above Interact, Reload's size", function()
			local cx, cy, s = centre("Gun")
			expect(s).toBe(79)
			expect(cx).toBeNear(1125, 0.5)
			expect(cy).toBeNear(382, 0.5)
		end)
	end)

	-- every screen with no safe-area insets, and the small and the common phone with a
	-- 40 px notch / punch-hole inset on the right, the left or both sides (Roblox moves
	-- its thumbstick and jump button inside the safe area)
	local CASES = {}
	for _, screen in SCREENS do
		table.insert(CASES, { screen[1], screen[2], 0, 0 })
	end
	for _, screen in { { 800, 360 }, { 1600, 720 }, { 1334, 750 } } do
		for _, ins in { { 0, 40 }, { 40, 0 }, { 40, 40 } } do
			table.insert(CASES, { screen[1], screen[2], ins[1], ins[2] })
		end
	end

	for _, case in CASES do
		local W, H, IL, IR = case[1], case[2], case[3], case[4]
		local ins = { left = IL, right = IR }
		describe(string.format("Layout on %d x %d, insets %d / %d", W, H, IL, IR), function()
			local b = Layout.buttons(W, H, ins)
			local k = Layout.keepOut(W, H, ins)
			local hud = Layout.hud(W, H, ins)

			it("has every button, square, at least 64 x 64, on screen", function()
				for _, name in BUTTONS do
					local box = b[name]
					expect(box ~= nil).toBe(true)
					expect(box.w >= 64 and box.h >= 64).toBe(true)
					expect(box.w).toBe(box.h)
					expect(inside(box, W, H)).toBe(true)
				end
			end)

			it("no two buttons overlap (at least 8 px apart)", function()
				for i = 1, #BUTTONS do
					for j = i + 1, #BUTTONS do
						if overlap(b[BUTTONS[i]], b[BUTTONS[j]], MIN_GAP) then
							error(BUTTONS[i] .. " overlaps " .. BUTTONS[j])
						end
					end
				end
			end)

			it("no button covers the thumbstick (left 40% x bottom 50%)", function()
				expect(k.thumb.x).toBe(0)
				expect(k.thumb.w).toBeNear(0.4 * W + IL, 0.01)
				expect(k.thumb.y).toBeNear(0.5 * H, 0.01)
				for _, name in BUTTONS do
					if overlap(b[name], k.thumb) then
						error(name .. " covers the thumbstick")
					end
				end
			end)

			it("no button covers the jump circle (centre (W-0.12H, H-0.2H), r 0.1H, moved in by the inset)", function()
				local cx, cy, r = W - IR - 0.12 * H, H - 0.2 * H, 0.1 * H
				for _, name in BUTTONS do
					if distToBox(cx, cy, b[name]) <= r then
						error(name .. " covers the jump circle")
					end
				end
			end)

			it("no button covers the jump keep-out box (look notes 7.2)", function()
				expect(k.jump.x).toBeNear(W - IR - math.max(0.3 * H, 115), 0.01)
				expect(k.jump.y).toBeNear(H - math.max(0.32 * H, 115), 0.01)
				-- the box holds the whole jump circle
				expect(k.jump.x <= W - IR - 0.22 * H).toBe(true)
				expect(k.jump.y <= H - 0.3 * H).toBe(true)
				for _, name in BUTTONS do
					if overlap(b[name], k.jump) then
						error(name .. " covers the jump button")
					end
				end
			end)

			it("buttons and HUD keep out of the top bar and the menu/chat corner", function()
				local all: { [string]: Box } = table.clone(b)
				all.coins = hud.coins
				all.coinDelta = hud.coinDelta
				all.arrow = hud.arrow
				all.distance = hud.distance
				all.message = hud.message
				for i, s in hud.stars do
					all["star" .. i] = s
				end
				for name, box in all do
					if box.y < 64 then
						error(name .. " is in the top 64 px")
					end
					if overlap(box, k.corner) then
						error(name .. " is in Roblox's top-left corner")
					end
					if not inside(box, W, H) then
						error(name .. " is off screen")
					end
				end
			end)

			it("HUD panels cover no button, keep-out or each other", function()
				local panels: { [string]: Box } = {
					coins = hud.coins,
					coinDelta = hud.coinDelta,
					arrow = hud.arrow,
					distance = hud.distance,
					message = hud.message,
				}
				for i, s in hud.stars do
					panels["star" .. i] = s
				end
				for name, box in panels do
					for _, bn in BUTTONS do
						if overlap(box, b[bn]) then
							error(name .. " covers " .. bn)
						end
					end
					if overlap(box, k.thumb) or overlap(box, k.jump) then
						error(name .. " covers a Roblox control")
					end
					if overlap(box, hud.crosshair) then
						error(name .. " covers the crosshair")
					end
				end
				local names = {}
				for name in panels do
					table.insert(names, name)
				end
				table.sort(names)
				for i = 1, #names do
					for j = i + 1, #names do
						local a, c = names[i], names[j]
						if overlap(panels[a], panels[c]) then
							error(a .. " overlaps " .. c)
						end
					end
				end
			end)

			it("text stays readable: coins at least 34 px tall, stars and distance at least 16", function()
				expect(hud.coins.h >= 34).toBe(true)
				expect(hud.distance.h >= 16).toBe(true)
				for _, s in hud.stars do
					expect(s.h >= 16).toBe(true)
				end
			end)
		end)
	end

	describe("Layout.fit (a live jump button where we didn't expect it)", function()
		it("800 x 360 with a 40 px right inset: the jump box moves in and FIRE stays clear", function()
			local k = Layout.keepOut(800, 360, { left = 0, right = 40 })
			local b = Layout.buttons(800, 360, { left = 0, right = 40 })
			expect(overlap(b.Shoot, k.jump)).toBe(false)
			-- without the inset, FIRE would sit on the moved jump button
			local flat = Layout.buttons(800, 360)
			expect(overlap(flat.Shoot, k.jump)).toBe(true)
		end)
		it("moves the right-hand buttons left until they clear a reported jump button", function()
			-- Roblox's jump button seen at x 650-720, y 270-340 on 800 x 360, no inset known
			local jump = { x = 650, y = 270, w = 70, h = 70 }
			local ins = Layout.fit(800, 360, { left = 0, right = 0 }, jump)
			expect(ins.right > 0).toBe(true)
			local b = Layout.buttons(800, 360, ins)
			for _, name in BUTTONS do
				if overlap(b[name], jump, 6) then
					error(name .. " still covers the jump button")
				end
				expect(b[name].x >= 0.4 * 800 or b[name].y + b[name].h <= 180).toBe(true)
			end
		end)
		it("keeps the insets when the jump button is clear or unknown", function()
			local ins = { left = 10, right = 20 }
			local same = Layout.fit(1600, 720, ins, nil)
			expect(same.left).toBe(10)
			expect(same.right).toBe(20)
			local clear = Layout.fit(1600, 720, ins, { x = 1500, y = 600, w = 60, h = 60 })
			expect(clear.right).toBe(20)
		end)
	end)

	describe("Layout.hud on 1600 x 720 (look notes 7.4)", function()
		local hud = Layout.hud(1600, 720)
		it("coins panel: right edge 1536, top 65, 216 x 61", function()
			expect(hud.coins.x + hud.coins.w).toBeNear(1536, 0.5)
			expect(hud.coins.y).toBeNear(65, 0.5)
			expect(hud.coins.w).toBeNear(216, 0.5)
			expect(hud.coins.h).toBeNear(61, 0.5)
		end)
		it("5 stars of 43 px, 6 px apart, right-aligned 8 px under the coins", function()
			expect(#hud.stars).toBe(5)
			expect(hud.stars[5].x + hud.stars[5].w).toBeNear(1536, 0.5)
			expect(hud.stars[1].w).toBeNear(43, 0.5)
			expect(hud.stars[2].x - (hud.stars[1].x + hud.stars[1].w)).toBeNear(6, 0.01)
			expect(hud.stars[1].y).toBeNear(65 + 61 + 8, 0.5)
		end)
		it("the job arrow's top centre is at (800, 79)", function()
			expect(hud.arrow.x + hud.arrow.w / 2).toBeNear(800, 0.5)
			expect(hud.arrow.y).toBeNear(79, 0.5)
		end)
	end)

	describe("Layout.commas", function()
		it("groups thousands", function()
			expect(Layout.commas(0)).toBe("0")
			expect(Layout.commas(999)).toBe("999")
			expect(Layout.commas(1000)).toBe("1,000")
			expect(Layout.commas(12345)).toBe("12,345")
			expect(Layout.commas(1234567)).toBe("1,234,567")
			expect(Layout.commas(-1234)).toBe("-1,234")
			expect(Layout.commas(12.6)).toBe("13")
		end)
	end)
end
