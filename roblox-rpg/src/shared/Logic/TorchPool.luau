--!strict
-- Torch light pool (low-poly style guide 1.3): 4 PointLights follow the torches nearest the
-- camera within 70 studs; none casts shadows (ShadowMap can't shadow local lights). Pure: no
-- Roblox APIs.

local TorchPool = {}

TorchPool.MAX_LIGHTS = 4
TorchPool.SHADOWED = 0
TorchPool.RANGE = 70
TorchPool.REASSIGN = 0.5 -- seconds between picks
TorchPool.TWEEN = 0.3
TorchPool.BRIGHTNESS = 1.5
TorchPool.LIGHT_RANGE = 18

type P = { x: number, y: number, z: number }

-- Indices of the torches to light, nearest first.
function TorchPool.pick(torches: { P }, cx: number, cy: number, cz: number): { number }
	local cand = {}
	local r2 = TorchPool.RANGE * TorchPool.RANGE
	for i, p in torches do
		local dx, dy, dz = p.x - cx, p.y - cy, p.z - cz
		local d2 = dx * dx + dy * dy + dz * dz
		if d2 <= r2 then
			table.insert(cand, { i = i, d2 = d2 })
		end
	end
	table.sort(cand, function(a, b)
		if a.d2 == b.d2 then
			return a.i < b.i
		end
		return a.d2 < b.d2
	end)
	local out = {}
	for k = 1, math.min(TorchPool.MAX_LIGHTS, #cand) do
		out[k] = cand[k].i
	end
	return out
end

function TorchPool.hasShadow(rank: number): boolean
	return rank <= TorchPool.SHADOWED
end

-- Brightness and range at time t for a light with phase p.
function TorchPool.flicker(t: number, p: number): (number, number)
	local tau = 2 * math.pi
	local b = TorchPool.BRIGHTNESS * (1 + 0.14 * math.sin(tau * 7 * t + p) + 0.08 * math.sin(tau * 13 * t + 2 * p))
	local r = TorchPool.LIGHT_RANGE * (1 + 0.03 * math.sin(tau * 5 * t + p))
	return b, r
end

return TorchPool
